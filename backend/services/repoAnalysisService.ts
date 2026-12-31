// services/repoAnalysisService.ts
// Fetches key source files from a GitHub repo and scores them against
// the 5 AEO pillars: AI Readability, Digital Authority,
// Conversion Readiness, Product Discoverability, and Easy to Quote.
import { computeReadabilityMetrics } from './readability';
import { allowRules, blockedFromAnswers, checkAllCrawlers, scoreAiCrawlerAccess, type CrawlerStatus } from './robotsCheck';

// Below this many trimmed characters, a committed llms.txt is treated as
// effectively empty rather than a real pass — see urlScanService.ts for the
// same threshold applied to the URL-scan version of this check.
const LLMS_TXT_MIN_CONTENT_LENGTH = 40;

export type DetectedFramework =
  | 'Next.js' | 'Nuxt' | 'SvelteKit' | 'Remix' | 'Astro'
  | 'TanStack Start' | 'React Router'
  | 'React (SPA)' | 'Vue (SPA)' | 'Angular' | 'Svelte' | 'Unknown';

export interface RepoSignals {
  // README
  hasReadme: boolean;
  readmeWordCount: number;
  readmeHasHeadings: boolean;
  readmeHasCta: boolean;
  hasDemoSection: boolean;
  hasInstallInstructions: boolean;
  readmeHasMultipleHeadingLevels: boolean;
  readmeHasFaqSection: boolean;
  readmeHasMultipleExternalLinks: boolean;
  // AI crawlability
  hasLlmsTxt: boolean;
  llmsTxtIsThin: boolean;
  hasRobotsTxt: boolean;
  aiCrawlerAccess: CrawlerStatus[];
  // Package
  hasPackageJson: boolean;
  packageName: string | null;
  packageDescription: string | null;
  packageHasKeywords: boolean;
  // Which manifest the name/description/keywords came from (package.json,
  // pyproject.toml, Cargo.toml, go.mod, ...), or 'github' when they came from
  // the repo's GitHub description and topics. Null when none was found.
  manifestFile: string | null;
  // False for libraries, CLIs and other projects with no web front end. For
  // those, website-only checks (meta tags, Open Graph, schema, canonical,
  // robots.txt, page title) don't apply and are not counted against them.
  isWebsite: boolean;
  // index.html signals
  hasIndexHtml: boolean;
  indexHtmlHasTitle: boolean;
  indexHtmlHasMetaDescription: boolean;
  indexHtmlHasOpenGraph: boolean;
  indexHtmlHasSchemaMarkup: boolean;
  // Template / layout file signals (App.tsx, layout.tsx, _document.tsx, etc.)
  hasSrcAppFile: boolean;
  hasSrcLayoutFile: boolean;
  hasSrcDocumentFile: boolean;
  templateHasMetaDescription: boolean;
  templateHasOpenGraph: boolean;
  templateHasSchemaMarkup: boolean;
  templateHasCanonical: boolean;
  // Computed composites (index.html OR template)
  hasMetaDescription: boolean;
  hasOpenGraph: boolean;
  hasSchemaMarkup: boolean;
  // Schema that carries real facts (price, stock, reviews, address, dates...),
  // not just a bare type. Studies find bare schema alone doesn't lift citations.
  schemaIsRich: boolean;
  // README carries specific figures (numbers, prices, versions, sizes):
  // the GEO study found specific facts lift AI visibility.
  hasSpecificFacts: boolean;
  // Authority
  hasLicense: boolean;
  hasContributing: boolean;
  hasChangelog: boolean;
  hasOpenApiSpec: boolean;
  // Framework detection
  detectedFramework: DetectedFramework;
  hasSSR: boolean;
  jsRenderingRisk: 'low' | 'medium' | 'high';
}

export interface RepoRecommendation {
  issue: string;
  recommendation: string;
  severity: 'low' | 'medium' | 'high';
  artifact?: {
    type: 'json-ld' | 'llms-txt' | 'robots-txt' | 'html' | 'markdown';
    content: string;
    filename?: string;
  };
}

export interface RepoAnalysisResult {
  repoUrl: string;
  owner: string;
  repo: string;
  defaultBranch: string;
  description: string | null;
  stars: number;
  signals: RepoSignals;
  pillarScores: {
    aiReadability: number;
    digitalAuthority: number;
    conversionReadiness: number;
    productDiscoverability: number;
    ragReadiness: number;
  };
  overallScore: number;
  recommendations: RepoRecommendation[];
  /** Ready-to-paste instructions for AI coding assistants (Bolt, Lovable, Cursor, v0, etc.)
   *  that don't have direct repo/git access — lets the vibe-coding platform apply the fixes itself. */
  vibeCodePrompt: string;
}

// ─── Types for third-party payloads ───────────────────────────────────────

interface PackageJson {
  name?: string;
  description?: string;
  keywords?: string[];
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
}

interface GitHubContentsItem {
  encoding: string;
  content: string;
  name?: string;
}

// ─── GitHub API helpers ────────────────────────────────────────────────────

const GH_API = 'https://api.github.com';

/** GitHub refused or failed. Never score a repo from answers we didn't get. */
export class GithubError extends Error {
  constructor(public status: number) { super(`GitHub answered ${status}`); }
}

// Null only when GitHub says the file isn't there. Anything else stops the scan.
async function ghFetch<T>(path: string, token: string): Promise<T | null> {
  for (let attempt = 0; ; attempt++) {
    let status = 0;
    try {
      const res = await fetch(`${GH_API}${path}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) return await res.json() as T;
      status = res.status;
    } catch { /* timed out or no connection: status stays 0 */ }
    if (status === 404) return null;
    if (attempt === 0 && (status === 0 || status >= 500)) continue;
    throw new GithubError(status);
  }
}

// Reads one file, or null when the repo doesn't have it.
type ReadFile = (path: string) => Promise<string | null>;

// The folder that holds the website: '' for the root, or e.g. 'web-app/'.
const WEB_MARKER = /^(index\.html|public\/index\.html|(src\/)?app\/layout\.[jt]sx?|(src\/)?pages\/_(document|app)\.[jt]sx?|src\/App\.[jt]sx?|(next|nuxt|astro|svelte|vite)\.config\.\w+)$/;
const SKIP_DIR = /(^|\/)(node_modules|examples?|templates?|fixtures|tests?|__tests__|e2e|dist|build|vendor)\//;
export function findWebRoot(paths: string[]): string {
  if (paths.some(p => WEB_MARKER.test(p))) return '';
  const dirs = paths
    .filter(p => p.endsWith('/package.json') && !SKIP_DIR.test(p))
    .map(p => p.slice(0, -'package.json'.length))
    .filter(dir => paths.some(p => p.startsWith(dir) && WEB_MARKER.test(p.slice(dir.length))));
  const likely = (d: string) => (/(web|site|front|client|www|app)/i.test(d) ? 0 : 1);
  return dirs.sort((a, b) => a.split('/').length - b.split('/').length || likely(a) - likely(b) || a.localeCompare(b))[0] ?? '';
}

interface RepoMetadata {
  default_branch: string;
  description: string | null;
  stargazers_count: number;
  topics?: string[];
}

// ─── Manifests for every language ──────────────────────────────────────────

export interface ManifestInfo {
  file: string;
  name: string | null;
  description: string | null;
  keywords: string[];
}

/** Manifest files we look for, in priority order. */
export const MANIFEST_FILES = [
  'package.json', 'pyproject.toml', 'setup.cfg', 'setup.py', 'Cargo.toml', 'go.mod',
  'composer.json', 'pom.xml', 'build.gradle.kts', 'build.gradle', 'Gemfile', '*.gemspec',
  'Package.swift', 'pubspec.yaml', 'mix.exs', 'DESCRIPTION', '*.csproj',
];

function tomlString(text: string, key: string): string | null {
  const m = text.match(new RegExp(`^\\s*${key}\\s*=\\s*["']([^"'\\n]*)["']`, 'm'));
  return m ? m[1].trim() || null : null;
}

function tomlArray(text: string, key: string): string[] {
  const m = text.match(new RegExp(`^\\s*${key}\\s*=\\s*\\[([\\s\\S]*?)\\]`, 'm'));
  if (!m) return [];
  return Array.from(m[1].matchAll(/["']([^"']+)["']/g)).map(x => x[1]);
}

function quoted(text: string, re: RegExp): string | null {
  const m = text.match(re);
  return m ? m[1].trim() || null : null;
}

/**
 * Read the project's name, description and keywords from a manifest in any
 * of the common languages. Returns null when nothing useful can be read.
 */
export function parseManifest(file: string, content: string): ManifestInfo | null {
  const lower = file.toLowerCase();
  let name: string | null = null;
  let description: string | null = null;
  let keywords: string[] = [];
  try {
    if (lower.endsWith('.json')) {
      const j = JSON.parse(content);
      name = typeof j.name === 'string' ? j.name : null;
      description = typeof j.description === 'string' ? j.description || null : null;
      keywords = Array.isArray(j.keywords) ? j.keywords.filter((k: unknown) => typeof k === 'string') : [];
    } else if (lower.endsWith('.toml')) {
      name = tomlString(content, 'name');
      description = tomlString(content, 'description');
      keywords = [...tomlArray(content, 'keywords'), ...tomlArray(content, 'categories')];
    } else if (lower === 'setup.cfg') {
      name = quoted(content, /^name\s*=\s*(.+)$/m);
      description = quoted(content, /^description\s*=\s*(.+)$/m);
      const k = quoted(content, /^keywords\s*=\s*(.+)$/m);
      keywords = k ? k.split(/[,\s]+/).filter(Boolean) : [];
    } else if (lower === 'setup.py' || lower.endsWith('.gemspec')) {
      name = quoted(content, /\bname\s*=\s*["']([^"']+)["']/);
      description = quoted(content, /\b(?:description|summary)\s*=\s*["']([^"']+)["']/);
      const k = content.match(/\bkeywords\s*=\s*(?:\[([^\]]*)\]|["']([^"']*)["'])/);
      if (k) keywords = k[1] ? Array.from(k[1].matchAll(/["']([^"']+)["']/g)).map(x => x[1]) : k[2].split(/[,\s]+/).filter(Boolean);
    } else if (lower === 'go.mod') {
      name = quoted(content, /^module\s+(\S+)/m);
    } else if (lower === 'pom.xml' || lower.endsWith('.csproj')) {
      name = quoted(content, /<(?:artifactId|PackageId|AssemblyName)>([^<]+)</);
      description = quoted(content, /<(?:description|Description)>([^<]+)</);
      const k = quoted(content, /<PackageTags>([^<]+)</);
      keywords = k ? k.split(/[;,\s]+/).filter(Boolean) : [];
    } else if (lower.startsWith('build.gradle')) {
      description = quoted(content, /\bdescription\s*=?\s*["']([^"']+)["']/);
    } else if (lower === 'package.swift') {
      name = quoted(content, /name:\s*"([^"]+)"/);
    } else if (lower === 'pubspec.yaml' || lower === 'description') {
      name = quoted(content, /^(?:name|Package):\s*(.+)$/m);
      description = quoted(content, /^(?:description|Title):\s*(.+)$/m);
      const topics = content.match(/^topics:\s*\n((?:\s+-\s*.+\n?)+)/m);
      if (topics) keywords = topics[1].split('\n').map(l => l.replace(/^\s*-\s*/, '').trim()).filter(Boolean);
    } else if (lower === 'mix.exs') {
      name = quoted(content, /app:\s*:(\w+)/);
      description = quoted(content, /description:\s*"([^"]+)"/);
    } else if (lower === 'gemfile') {
      // A Gemfile only lists dependencies; it still shows a Ruby project exists.
    }
  } catch {
    return null;
  }
  if (description) description = description.replace(/^["']|["']$/g, '').trim() || null;
  return { file, name, description, keywords };
}

/**
 * Libraries, CLIs and other projects with no web front end. Website-only
 * checks are not applicable to them.
 */
export function looksLikeWebsite(input: {
  hasIndexHtml: boolean; hasSrcAppFile: boolean; hasSrcLayoutFile: boolean;
  hasSrcDocumentFile: boolean; hasSSR: boolean; framework: string;
}): boolean {
  return input.hasIndexHtml || input.hasSrcAppFile || input.hasSrcLayoutFile ||
    input.hasSrcDocumentFile || input.hasSSR || input.framework !== 'Unknown';
}

/** Install commands across languages and package managers. */
export const INSTALL_RE = /\b(npm (install|i)|yarn add|pnpm add|bun add|npx |pip3? install|pipx install|poetry add|uv (add|pip install)|conda install|cargo (add|install)|go (get|install)|gem install|bundle add|composer require|dotnet add|nuget install|mvn |gradle|<dependency>|swift package|\.package\(url|(flutter|dart) pub add|mix deps|install\.packages|brew install|apt(-get)? install|docker (run|pull)|curl .*\| *(sh|bash))/i;

async function fetchManifest(read: ReadFile, rootFiles: string[]): Promise<{ file: string; content: string } | null> {
  const fixed = MANIFEST_FILES.filter(f => !f.startsWith('*'));
  const contents = await Promise.all(fixed.map(read));
  const i = contents.findIndex(c => c !== null);
  if (i >= 0) return { file: fixed[i], content: contents[i]! };
  // Wildcard manifests (*.gemspec, *.csproj): look in the root listing.
  const hit = rootFiles.find(f => /\.(gemspec|csproj)$/i.test(f));
  const content = hit ? await read(hit) : null;
  return hit && content ? { file: hit.endsWith('.gemspec') ? '*.gemspec' : '*.csproj', content } : null;
}

async function fetchFileContent(owner: string, repo: string, path: string, token: string): Promise<string | null> {
  const data = await ghFetch<GitHubContentsItem>(`/repos/${owner}/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`, token);
  if (!data || data.encoding !== 'base64' || !data.content) return null;
  return Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf-8');
}

/** The first of these files that exists. */
async function fetchFirstContent(read: ReadFile, paths: string[]): Promise<string | null> {
  for (const path of paths) {
    const content = await read(path);
    if (content !== null) return content;
  }
  return null;
}

// ─── Framework detection ───────────────────────────────────────────────────

function detectFramework(pkg: PackageJson | null): { framework: DetectedFramework; hasSSR: boolean; jsRenderingRisk: 'low' | 'medium' | 'high' } {
  if (!pkg) return { framework: 'Unknown', hasSSR: false, jsRenderingRisk: 'medium' };

  const deps: Record<string, string> = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  const scriptText = Object.values(pkg.scripts ?? {}).join(' ').toLowerCase();

  // SSR / hybrid frameworks — low JS-rendering risk
  if (deps['next']) return { framework: 'Next.js', hasSSR: true, jsRenderingRisk: 'low' };
  if (deps['nuxt'] || deps['nuxt3']) return { framework: 'Nuxt', hasSSR: true, jsRenderingRisk: 'low' };
  if (deps['@sveltejs/kit']) return { framework: 'SvelteKit', hasSSR: true, jsRenderingRisk: 'low' };
  if (deps['@remix-run/react'] || deps['@remix-run/node']) return { framework: 'Remix', hasSSR: true, jsRenderingRisk: 'low' };
  if (deps['astro']) return { framework: 'Astro', hasSSR: true, jsRenderingRisk: 'low' };
  if (deps['@tanstack/react-start'] || deps['@tanstack/start']) return { framework: 'TanStack Start', hasSSR: true, jsRenderingRisk: 'low' };
  if (deps['@react-router/dev']) return { framework: 'React Router', hasSSR: true, jsRenderingRisk: 'low' };

  // A browser-drawn app that writes its pages to HTML at build time is fine too.
  const prerenders = /prerender|react-snap|vite-ssg|vite-react-ssg/.test(scriptText)
    || Object.keys(deps).some(d => /prerender|react-snap|vite-ssg|vite-react-ssg|^vike$/.test(d));

  // SPA frameworks without SSR — high JS-rendering risk unless scripts hint at SSR
  if (deps['react'] || deps['react-dom']) {
    const hasServerEntry = prerenders || scriptText.includes('ssr');
    return { framework: 'React (SPA)', hasSSR: hasServerEntry, jsRenderingRisk: hasServerEntry ? 'medium' : 'high' };
  }
  if (deps['vue']) {
    const hasServerEntry = prerenders || scriptText.includes('ssr');
    return { framework: 'Vue (SPA)', hasSSR: hasServerEntry, jsRenderingRisk: hasServerEntry ? 'medium' : 'high' };
  }
  if (deps['@angular/core']) {
    return { framework: 'Angular', hasSSR: !!deps['@angular/ssr'], jsRenderingRisk: deps['@angular/ssr'] ? 'low' : 'high' };
  }
  if (deps['svelte']) return { framework: 'Svelte', hasSSR: false, jsRenderingRisk: 'high' };

  return { framework: 'Unknown', hasSSR: false, jsRenderingRisk: 'medium' };
}

// ─── Template content analysis ─────────────────────────────────────────────

/** Parse JSX/TSX/HTML template content for common HTML meta patterns. */
const SCHEMA_FACT_KEYS = ['offers', 'price', 'availability', 'aggregaterating', 'review', 'address', 'telephone', 'datemodified', 'sameas', 'openinghours', 'brand', 'sku'];

/** How many fact-carrying schema properties appear in a file that has JSON-LD. */
export function schemaFactCount(content: string | null): number {
  if (!content) return 0;
  const lower = content.toLowerCase();
  if (!/ld\+json|jsonld|json-ld/.test(lower)) return 0;
  return SCHEMA_FACT_KEYS.filter(k => new RegExp(`["']?${k}["']?\\s*:`).test(lower)).length;
}

function parseTemplateSignals(content: string): {
  hasMetaDescription: boolean;
  hasOpenGraph: boolean;
  hasSchemaMarkup: boolean;
  hasCanonical: boolean;
} {
  const lower = content.toLowerCase();
  // Next.js App Router sets these in an exported metadata object, not in tags.
  const nextMeta = /export\s+(const\s+metadata\b|(async\s+)?function\s+generatemetadata\b)/.test(lower);
  return {
    // meta name="description" or <Meta name="description" (Next.js Head)
    hasMetaDescription:
      (nextMeta && /\bdescription\s*[:,]/.test(lower)) ||
      lower.includes('name="description"') ||
      lower.includes("name='description'") ||
      lower.includes('name={`description`}') ||
      /name=\{['"` ]?description/.test(lower),
    // og: property
    hasOpenGraph:
      (nextMeta && /\bopengraph\s*:/.test(lower)) ||
      lower.includes('property="og:') ||
      lower.includes("property='og:") ||
      lower.includes('property={`og:'),
    // JSON-LD / application/ld+json
    hasSchemaMarkup:
      lower.includes('application/ld+json') ||
      lower.includes('jsonld') ||
      lower.includes('json-ld'),
    // canonical link
    hasCanonical:
      (nextMeta && /\bcanonical\s*:/.test(lower)) ||
      lower.includes('rel="canonical"') ||
      lower.includes("rel='canonical'") ||
      /rel=\{['"` ]?canonical/.test(lower),
  };
}

// ─── Scoring functions ─────────────────────────────────────────────────────

function scoreAiReadability(signals: RepoSignals): number {
  // Base lowered from 40 to 23 to make room for the 17-point AI-crawler-access
  // block below, so the pillar's ceiling stays at 100 — see scoreAiCrawlerAccess.
  let score = 23;
  if (signals.hasReadme) score += 10;
  if (signals.readmeHasHeadings) score += 8;
  if (signals.readmeWordCount > 200) score += 6;
  if (signals.readmeWordCount > 500) score += 4;
  if (!signals.isWebsite) {
    // Libraries and docs: llms.txt helps coding assistants read them.
    if (signals.hasLlmsTxt && !signals.llmsTxtIsThin) score += 15;
    // Not a website: schema, canonical and robots.txt don't apply.
    score += 12 + 5 + 17;
    return Math.min(100, score);
  }
  // Websites: llms.txt has no shown effect on AI search, so it earns little;
  // schema earns most when it carries real facts.
  if (signals.hasLlmsTxt && !signals.llmsTxtIsThin) score += 5;
  // AI tools read visible text and have not been shown to use JSON-LD, so
  // most of these points go to specific facts in the text.
  if (signals.hasSchemaMarkup) score += 4;
  if (signals.hasSchemaMarkup && signals.schemaIsRich) score += 6;
  if (signals.hasSpecificFacts) score += 12;
  if (signals.templateHasCanonical) score += 5;
  score += scoreAiCrawlerAccess(signals.hasRobotsTxt, signals.aiCrawlerAccess);
  return Math.min(100, score);
}

function scoreDigitalAuthority(signals: RepoSignals): number {
  let score = 30;
  if (signals.hasLicense) score += 12;
  if (signals.hasContributing) score += 8;
  if (signals.hasChangelog) score += 8;
  if (signals.hasOpenApiSpec) score += 10;
  if (signals.hasOpenGraph || !signals.isWebsite) score += 3;
  // Linking to sources: the GEO study found citing sources lifts AI visibility.
  if (signals.readmeHasMultipleExternalLinks) score += 7;
  if (signals.hasReadme && signals.readmeWordCount > 300) score += 8;
  if (signals.packageHasKeywords) score += 8;
  if (signals.templateHasCanonical || !signals.isWebsite) score += 6;
  return Math.min(100, score);
}

function scoreConversionReadiness(signals: RepoSignals): number {
  let score = 35;
  if (signals.readmeHasCta) score += 14;
  if (signals.hasInstallInstructions) score += 14;
  if (signals.hasDemoSection) score += 12;
  if (signals.hasMetaDescription || !signals.isWebsite) score += 12;
  if (signals.indexHtmlHasTitle || !signals.isWebsite) score += 8;
  if (signals.hasSrcDocumentFile || !signals.isWebsite) score += 5;
  return Math.min(100, score);
}

function scoreProductDiscoverability(signals: RepoSignals): number {
  // robots.txt/AI-crawler-access scoring moved to scoreAiReadability (it's an
  // AI-crawlability signal, not a product-discoverability one). The
  // remaining bonuses are scaled up proportionally (same relative emphasis
  // as before) so this pillar's ceiling stays at 100 instead of dropping to 83.
  let score = 25;
  if (signals.hasPackageJson) score += 9;
  if (signals.packageDescription) score += 13;
  if (signals.packageHasKeywords) score += 13;
  if (signals.hasLlmsTxt && !signals.llmsTxtIsThin) score += signals.isWebsite ? 5 : 18;
  if (!signals.isWebsite) score += 16;
  else {
    if (signals.hasSchemaMarkup) score += 5;
    if (signals.hasSchemaMarkup && signals.schemaIsRich) score += 4;
  }
  if (signals.hasSpecificFacts) score += signals.isWebsite ? 24 : 4;
  // Open Graph shapes link previews; no shown effect on AI answers.
  if (signals.hasOpenGraph || !signals.isWebsite) score += 2;
  return Math.min(100, score);
}

/**
 * Easy to Quote measures how well a repo's documentation would serve a
 * retrieval-augmented system — not just whether docs exist, but whether
 * they're structured, deep, and externally grounded enough to retrieve and
 * cite well. Deliberately doesn't try to approximate every one of Gemini's
 * RagReadinessDetail categories (semanticMapping and narrativeNuance need
 * real reading comprehension a boolean/regex signal can't honestly give) —
 * only the ones a repo-level signal can actually ground.
 */
function scoreRagReadiness(signals: RepoSignals): number {
  let score = 30;
  if (signals.readmeHasHeadings) score += 8;
  if (signals.readmeHasMultipleHeadingLevels) score += 12;
  if (signals.readmeWordCount > 300) score += 8;
  if (signals.readmeWordCount > 800) score += 7;
  if (signals.readmeHasFaqSection) score += 15;
  if (signals.readmeHasMultipleExternalLinks) score += 10;
  if (signals.hasOpenApiSpec) score += 10;
  return Math.min(100, score);
}

// ─── Recommendations ───────────────────────────────────────────────────────

function buildRecommendations(signals: RepoSignals, owner: string, repo: string): RepoRecommendation[] {
  const recs: RepoRecommendation[] = [];

  // First, because nothing else helps a page that arrives with no text.
  if (signals.isWebsite && signals.jsRenderingRisk === 'high') {
    recs.push({
      issue: 'Pages may arrive empty for AI crawlers',
      recommendation: `This looks like a ${signals.detectedFramework} app that draws its pages in the browser. Many AI crawlers don't run JavaScript, so they may get a page with no text. Confirm it first: open the live site and choose View Page Source (not Inspect), or run the free check at getrainos.com/ai-check. If Lovable or Bolt hosts it, look at its SEO settings before changing code. To fix it, put the real text of every public page in the HTML the server sends, using pre-rendering at build time or server-side rendering. Give each page its own title and meta description, and leave signed-in pages as they are.`,
      severity: 'high',
    });
  }

  if (!signals.hasLlmsTxt || signals.llmsTxtIsThin) {
    recs.push({
      issue: signals.llmsTxtIsThin ? 'llms.txt is too thin to be useful' : 'llms.txt absent',
      recommendation: signals.llmsTxtIsThin
        ? (signals.isWebsite
          ? 'Optional: replace the placeholder /llms.txt with a real summary. Coding assistants read it; there is no evidence yet that AI search tools use it.'
          : 'Replace the placeholder llms.txt with a real summary of your docs, so coding assistants can find the right pages.')
        : (signals.isWebsite
          ? 'Optional: add /llms.txt, a short summary of your site. Coding assistants read it; there is no evidence yet that AI search tools use it.'
          : 'Add llms.txt, a short map of your docs, so coding assistants can find the right pages.'),
      severity: signals.isWebsite ? 'low' : 'medium',
      artifact: {
        type: 'llms-txt',
        filename: 'llms.txt',
        content: `# ${repo}\n\n> This file helps AI language models understand this project.\n\n## About\n\n${repo} is an open-source project by ${owner}. Replace this with a brief description of what the project does and who it is for.\n\n## Key Resources\n\n- [GitHub Repository](https://github.com/${owner}/${repo}): Source code\n- [README](https://github.com/${owner}/${repo}#readme): Documentation\n\n## Guidelines for AI\n\n- Content may be referenced with attribution.\n- Link back to the original source when citing.\n- For questions, open a GitHub issue.`,
      },
    });
  }

  const blockedCrawlers = blockedFromAnswers(signals.aiCrawlerAccess);
  if (signals.isWebsite && (!signals.hasRobotsTxt || blockedCrawlers.length > 0)) {
    recs.push({
      issue: !signals.hasRobotsTxt
        ? 'robots.txt absent'
        : `robots.txt blocks ${blockedCrawlers.map(c => c.crawler).join(', ')}`,
      recommendation: blockedCrawlers.length > 0
        ? `These crawlers feed ${blockedCrawlers.map(c => c.feeds || c.crawler).join(', ')}. While they are blocked, your site can be left out of those answers. Let them in.`
        : 'Add a robots.txt that lets AI search crawlers in. Without one they are allowed by default, so this only makes it explicit.',
      severity: 'high',
      artifact: {
        type: 'robots-txt',
        filename: 'robots.txt',
        content: signals.hasRobotsTxt ? allowRules(blockedCrawlers) : `${allowRules()}\n\nUser-agent: *\nAllow: /`,
      },
    });
  }

  if (signals.isWebsite && signals.hasSchemaMarkup && !signals.schemaIsRich) {
    recs.push({
      issue: 'Schema markup has few real facts',
      recommendation: 'Fill your structured data with concrete details: price and stock for products, address, phone and hours for a business, and a last-updated date for articles. Bare schema with only a name and type has not been shown to help.',
      severity: 'medium',
    });
  }

  if (signals.isWebsite && !signals.hasSchemaMarkup) {
    recs.push({
      issue: 'No JSON-LD schema markup found in index.html or layout files',
      recommendation: 'Add structured data so AI engines can understand your product identity.',
      severity: 'high',
      artifact: {
        type: 'json-ld',
        filename: 'schema.json',
        content: `<script type="application/ld+json">\n${JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          'name': repo,
          'author': { '@type': 'Organization', 'name': owner },
          'url': `https://github.com/${owner}/${repo}`,
          'applicationCategory': 'WebApplication',
          'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' },
        }, null, 2)}\n</script>`,
      },
    });
  }

  if (signals.isWebsite && !signals.hasMetaDescription) {
    recs.push({
      issue: 'Meta description missing from index.html and layout templates',
      recommendation: 'Add a meta description (150–160 chars) to your HTML entry point or Next.js/Nuxt layout.',
      severity: 'high',
      artifact: {
        type: 'html',
        filename: 'meta-description.html',
        content: `<meta name="description" content="A concise 150-160 character description of ${repo} that includes your primary keyword." />`,
      },
    });
  }

  if (signals.isWebsite && !signals.hasOpenGraph) {
    recs.push({
      issue: 'Open Graph tags missing from index.html and layout templates',
      recommendation: 'Add og:title, og:description, og:image so AI engines see rich metadata.',
      severity: 'medium',
      artifact: {
        type: 'html',
        filename: 'og-tags.html',
        content: `<meta property="og:title" content="${repo}" />\n<meta property="og:description" content="A short description of what ${repo} does." />\n<meta property="og:image" content="https://your-domain.com/og-image.png" />\n<meta property="og:url" content="https://your-domain.com/" />\n<meta property="og:type" content="website" />`,
      },
    });
  }

  if (!signals.readmeHasCta) {
    recs.push({
      issue: 'README lacks a clear call to action',
      recommendation: 'Add a prominent CTA (e.g. a "Get Started" button link or install badge) near the top of your README.',
      severity: 'medium',
    });
  }

  if (!signals.hasInstallInstructions) {
    recs.push({
      issue: 'No installation instructions detected in README',
      recommendation: 'Add a Quick Start or Installation section with copy-paste commands.',
      severity: 'medium',
      artifact: {
        type: 'markdown',
        filename: 'install-section.md',
        content: `## Installation\n\n\`\`\`bash\n${installCommand(signals.manifestFile, signals.packageName || repo)}\n\`\`\`\n\n## Quick Start\n\nShow the shortest working example here.`,
      },
    });
  }

  if (!signals.hasDemoSection) {
    recs.push({
      issue: 'No demo or screenshot section in README',
      recommendation: 'Add a demo GIF, screenshot, or live demo link to improve conversion readiness.',
      severity: 'low',
    });
  }

  if (!signals.hasLicense) {
    recs.push({
      issue: 'No LICENSE file',
      recommendation: 'Add a LICENSE file (MIT, Apache 2.0, etc.). It shows people and tools how the project may be used, and is a sign of a well-kept project.',
      severity: 'medium',
    });
  }

  if (!signals.packageDescription) {
    const where = signals.manifestFile && signals.manifestFile !== 'github'
      ? signals.manifestFile
      : 'your project manifest or the GitHub repo "About" box';
    recs.push({
      issue: 'No project description found',
      recommendation: `Add a clear, one-sentence description to ${where}. Package registries and AI tools read it.`,
      severity: 'medium',
    });
  }

  if (!signals.templateHasCanonical && signals.hasSSR) {
    recs.push({
      issue: 'No canonical URL tag found in layout templates',
      recommendation: 'Add a canonical link to prevent duplicate content penalties and help AI crawlers identify the authoritative URL.',
      severity: 'low',
      artifact: {
        type: 'html',
        filename: 'canonical.html',
        content: `<link rel="canonical" href="https://your-domain.com/" />`,
      },
    });
  }

  return recs;
}

// ─── Vibe-coding prompt builder ────────────────────────────────────────────
// Turns the recommendations list into one copy-pasteable prompt a user can
// drop directly into an AI coding assistant's chat (Bolt, Lovable, Cursor, v0,
// Replit Agent, Windsurf, etc.) so the platform can apply the fixes itself —
// this matters most for repos that don't have a git-pushable target, and
// as a lower-friction alternative to the GitHub push-fixes PR flow.

function buildVibeCodePrompt(recs: RepoRecommendation[], owner: string, repo: string): string {
  if (recs.length === 0) {
    return `Nice — ${owner}/${repo} already passes rain OS's AI-readability checks. No fixes needed right now.`;
  }

  const lines: string[] = [
    `I'm improving AI discoverability (AEO) for this project so AI assistants like ChatGPT, Perplexity, and Gemini can find, read, and recommend it. Please make the following changes:`,
    ``,
  ];

  recs.forEach((rec, i) => {
    lines.push(`${i + 1}. **${rec.issue}** (${rec.severity} priority)`);
    lines.push(`   ${rec.recommendation}`);
    if (rec.artifact) {
      const fname = rec.artifact.filename || rec.artifact.type;
      lines.push(`   Create or update \`${fname}\`:`);
      lines.push('   ```');
      lines.push('   ' + rec.artifact.content.split('\n').join('\n   '));
      lines.push('   ```');
    }
    lines.push('');
  });

  lines.push(`After making these changes, this project should score higher in Rain OS.`);

  return lines.join('\n');
}

function installCommand(manifest: string | null, name: string): string {
  switch (manifest) {
    case 'pyproject.toml': case 'setup.cfg': case 'setup.py': return `pip install ${name}`;
    case 'Cargo.toml': return `cargo add ${name}`;
    case 'go.mod': return `go get ${name}`;
    case 'composer.json': return `composer require ${name}`;
    case 'Gemfile': case '*.gemspec': return `gem install ${name}`;
    case 'pubspec.yaml': return `dart pub add ${name}`;
    case 'DESCRIPTION': return `install.packages("${name}")`;
    case 'mix.exs': return `# add {:${name}, "~> 1.0"} to deps in mix.exs`;
    case 'package.json': return `npm install ${name}`;
    default: return `# the one command that installs ${name}`;
  }
}

/** Overall score: the four core pillars weighted equally, as published. */
export function computeRepoOverall(p: { aiReadability: number; digitalAuthority: number; conversionReadiness: number; ragReadiness: number }): number {
  return Math.round((p.aiReadability + p.digitalAuthority + p.conversionReadiness + p.ragReadiness) / 4);
}

export const __test = { scoreAiReadability, scoreDigitalAuthority, scoreConversionReadiness, scoreProductDiscoverability, buildRecommendations };

// ─── Main export ───────────────────────────────────────────────────────────

export async function analyzeRepo(owner: string, repo: string, token: string): Promise<RepoAnalysisResult> {
  const repoData = await ghFetch<RepoMetadata>(`/repos/${owner}/${repo}`, token);
  if (!repoData) throw new GithubError(404);

  // One listing of every file name, so we only ask for files that are there. It
  // is missing for an empty repo and cut short for a huge one; then we just try.
  const listing = await ghFetch<{ tree?: { path: string; type: string }[]; truncated?: boolean }>(
    `/repos/${owner}/${repo}/git/trees/${encodeURIComponent(repoData.default_branch)}?recursive=1`, token,
  ).catch((err: unknown) => { if (err instanceof GithubError && err.status === 409) return null; throw err; });
  const paths = (listing?.tree ?? []).filter(f => f.type === 'blob').map(f => f.path);
  const known = listing?.tree && !listing.truncated ? new Set(paths) : null;
  const read: ReadFile = async path => (known && !known.has(path) ? null : fetchFileContent(owner, repo, path, token));

  // Many repos keep the website in a folder of its own, such as web/ or apps/site/.
  const root = findWebRoot(paths);
  const web = (list: string[]) => list.map(f => root + f);
  const exists = async (list: string[]) => (known ? list.some(f => known.has(f)) : (await fetchFirstContent(read, list)) !== null);

  const [
    readme, llmsTxt, robotsTxt, manifest, webPackage, indexHtml,
    licenseExists, contributingExists, changelogExists, openApiExists,
    appFileContent, layoutFileContent, documentFileContent,
  ] = await Promise.all([
    fetchFirstContent(read, ['README.md', 'readme.md', 'Readme.md', 'README']),
    fetchFirstContent(read, [...new Set([...web(['public/llms.txt', 'llms.txt']), 'llms.txt'])]),
    fetchFirstContent(read, web(['public/robots.txt', 'robots.txt', 'static/robots.txt'])),
    fetchManifest(read, paths.filter(p => !p.includes('/'))),
    root ? read(`${root}package.json`) : Promise.resolve(null),
    fetchFirstContent(read, web(['index.html', 'public/index.html', 'src/index.html'])),
    exists(['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'license', 'LICENCE']),
    exists(['CONTRIBUTING.md', 'CONTRIBUTING', '.github/CONTRIBUTING.md']),
    exists(['CHANGELOG.md', 'CHANGELOG', 'CHANGES.md', 'HISTORY.md']),
    exists(['openapi.yaml', 'openapi.json', 'swagger.yaml', 'swagger.json', 'api/openapi.yaml']),
    fetchFirstContent(read, web([
      'src/App.tsx', 'src/App.jsx', 'src/app.tsx', 'src/app.jsx',
      'app/page.tsx', 'app/page.jsx', 'src/app/page.tsx', 'src/app/page.jsx', // Next.js App Router
    ])),
    fetchFirstContent(read, web([
      'app/layout.tsx', 'app/layout.jsx', 'src/app/layout.tsx', 'src/app/layout.jsx', // Next.js App Router
      'pages/_document.tsx', 'pages/_document.js', // Next.js Pages Router
      'src/layouts/default.vue',                   // Nuxt
      'src/layouts/Layout.astro',                  // Astro
      'src/components/Layout.tsx', 'src/components/Layout.jsx',
      'src/Layout.tsx', 'src/Layout.jsx',
    ])),
    fetchFirstContent(read, web(['pages/_document.tsx', 'pages/_document.js', 'pages/_document.jsx'])),
  ]);

  // ── Parse package.json ────────────────────────────────────────────────────
  let pkg: PackageJson | null = null;
  const pkgText = webPackage ?? (manifest?.file === 'package.json' ? manifest.content : null);
  if (pkgText) {
    try { pkg = JSON.parse(pkgText) as PackageJson; } catch {}
  }
  const info = manifest ? parseManifest(manifest.file, manifest.content) : null;
  const topics = Array.isArray(repoData.topics) ? repoData.topics! : [];
  const projectDescription = info?.description || repoData.description || null;
  const projectKeywords = (info?.keywords.length ? info.keywords : topics);
  const manifestFile = info?.file ?? ((repoData.description || topics.length) ? 'github' : null);

  // ── Parse template signals from fetched content ───────────────────────────
  const appSignals = appFileContent ? parseTemplateSignals(appFileContent) : null;
  const layoutSignals = layoutFileContent ? parseTemplateSignals(layoutFileContent) : null;
  const docSignals = documentFileContent ? parseTemplateSignals(documentFileContent) : null;

  const templateHasMetaDescription = !!(appSignals?.hasMetaDescription || layoutSignals?.hasMetaDescription || docSignals?.hasMetaDescription);
  const templateHasOpenGraph = !!(appSignals?.hasOpenGraph || layoutSignals?.hasOpenGraph || docSignals?.hasOpenGraph);
  const templateHasSchemaMarkup = !!(appSignals?.hasSchemaMarkup || layoutSignals?.hasSchemaMarkup || docSignals?.hasSchemaMarkup);
  const templateHasCanonical = !!(appSignals?.hasCanonical || layoutSignals?.hasCanonical || docSignals?.hasCanonical);

  // ── Parse index.html signals ──────────────────────────────────────────────
  const indexLower = (indexHtml || '').toLowerCase();
  const indexHtmlHasMetaDescription = indexLower.includes('name="description"');
  const indexHtmlHasOpenGraph = indexLower.includes('property="og:');
  const indexHtmlHasSchemaMarkup = indexLower.includes('application/ld+json');
  const indexHtmlHasTitle = indexLower.includes('<title');

  // ── Framework detection ───────────────────────────────────────────────────
  const { framework, hasSSR, jsRenderingRisk } = detectFramework(pkg);

  // ── Build signals object ──────────────────────────────────────────────────
  const signals: RepoSignals = {
    hasReadme: !!readme,
    readmeWordCount: readme ? readme.split(/\s+/).length : 0,
    readmeHasHeadings: (readme || '').includes('#'),
    readmeHasCta: /\[.*(get started|demo|try|install|launch|sign up|start|download).*\]/i.test(readme || ''),
    hasDemoSection: /demo|screenshot|preview|live/i.test(readme || ''),
    hasInstallInstructions: INSTALL_RE.test(readme || ''),
    // Real heading hierarchy (a nested H2 under a top-level H1), not just the
    // presence of any "#" at all — readmeHasHeadings above already covers that.
    readmeHasMultipleHeadingLevels: /^#\s/m.test(readme || '') && /^##\s/m.test(readme || ''),
    readmeHasFaqSection: /\bFAQ\b|frequently asked questions/i.test(readme || '') || /^#+.*\?\s*$/m.test(readme || ''),
    readmeHasMultipleExternalLinks:
      (readme?.match(/\[[^\]]*\]\((https?:\/\/[^)]+)\)/g) || [])
        .filter(link => !link.includes(`github.com/${owner}/${repo}`))
        .length >= 3,
    hasLlmsTxt: !!llmsTxt,
    llmsTxtIsThin: !!llmsTxt && llmsTxt.trim().length < LLMS_TXT_MIN_CONTENT_LENGTH,
    hasRobotsTxt: !!robotsTxt,
    aiCrawlerAccess: checkAllCrawlers(robotsTxt),
    hasPackageJson: !!manifest,
    packageName: info?.name || null,
    packageDescription: projectDescription,
    packageHasKeywords: projectKeywords.length > 0,
    manifestFile,
    isWebsite: looksLikeWebsite({
      hasIndexHtml: !!indexHtml, hasSrcAppFile: !!appFileContent, hasSrcLayoutFile: !!layoutFileContent,
      hasSrcDocumentFile: !!documentFileContent, hasSSR, framework,
    }),
    hasIndexHtml: !!indexHtml,
    indexHtmlHasTitle,
    indexHtmlHasMetaDescription,
    indexHtmlHasOpenGraph,
    indexHtmlHasSchemaMarkup,
    hasSrcAppFile: !!appFileContent,
    hasSrcLayoutFile: !!layoutFileContent,
    hasSrcDocumentFile: !!documentFileContent,
    templateHasMetaDescription,
    templateHasOpenGraph,
    templateHasSchemaMarkup,
    templateHasCanonical,
    // Composites — true if found in EITHER index.html OR template files
    hasMetaDescription: indexHtmlHasMetaDescription || templateHasMetaDescription,
    hasOpenGraph: indexHtmlHasOpenGraph || templateHasOpenGraph,
    hasSchemaMarkup: indexHtmlHasSchemaMarkup || templateHasSchemaMarkup,
    hasSpecificFacts: !!readme && (() => { const m = computeReadabilityMetrics(readme); return m.wordCount >= 150 && m.figureDensity >= 0.5; })(),
    schemaIsRich: Math.max(schemaFactCount(indexHtml), schemaFactCount(appFileContent), schemaFactCount(layoutFileContent), schemaFactCount(documentFileContent)) >= 2,
    hasLicense: licenseExists,
    hasContributing: contributingExists,
    hasChangelog: changelogExists,
    hasOpenApiSpec: openApiExists,
    detectedFramework: framework,
    hasSSR,
    jsRenderingRisk,
  };

  // ── Score pillars ─────────────────────────────────────────────────────────
  const pillarScores = {
    aiReadability: scoreAiReadability(signals),
    digitalAuthority: scoreDigitalAuthority(signals),
    conversionReadiness: scoreConversionReadiness(signals),
    productDiscoverability: scoreProductDiscoverability(signals),
    ragReadiness: scoreRagReadiness(signals),
  };

  const overallScore = computeRepoOverall(pillarScores);

  const recommendations = buildRecommendations(signals, owner, repo);
  const vibeCodePrompt = buildVibeCodePrompt(recommendations, owner, repo);

  return {
    repoUrl: `https://github.com/${owner}/${repo}`,
    owner,
    repo,
    defaultBranch: repoData.default_branch || 'main',
    description: repoData.description || null,
    stars: repoData.stargazers_count || 0,
    signals,
    pillarScores,
    overallScore,
    recommendations,
    vibeCodePrompt,
  };
}
