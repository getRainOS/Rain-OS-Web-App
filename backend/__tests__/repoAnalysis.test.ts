import { describe, it, expect } from 'vitest';
import { schemaFactCount, parseManifest, looksLikeWebsite, computeRepoOverall, INSTALL_RE, __test } from '../services/repoAnalysisService';

describe('parseManifest — every language', () => {
  it('package.json', () => {
    const m = parseManifest('package.json', JSON.stringify({ name: 'x', description: 'A tool', keywords: ['a'] }))!;
    expect(m).toMatchObject({ name: 'x', description: 'A tool', keywords: ['a'] });
  });
  it('pyproject.toml', () => {
    const m = parseManifest('pyproject.toml', '[project]\nname = "pyx"\ndescription = "Python lib"\nkeywords = ["data", "ml"]\n')!;
    expect(m).toMatchObject({ name: 'pyx', description: 'Python lib', keywords: ['data', 'ml'] });
  });
  it('setup.py', () => {
    const m = parseManifest('setup.py', 'setup(name="sp", description="Setup lib", keywords=["k1"])')!;
    expect(m).toMatchObject({ name: 'sp', description: 'Setup lib', keywords: ['k1'] });
  });
  it('Cargo.toml', () => {
    const m = parseManifest('Cargo.toml', '[package]\nname = "rs"\ndescription = "Rust crate"\nkeywords = ["cli"]\ncategories = ["parsing"]\n')!;
    expect(m).toMatchObject({ name: 'rs', description: 'Rust crate', keywords: ['cli', 'parsing'] });
  });
  it('go.mod', () => {
    expect(parseManifest('go.mod', 'module github.com/a/b\n\ngo 1.22\n')!.name).toBe('github.com/a/b');
  });
  it('composer.json', () => {
    expect(parseManifest('composer.json', '{"name":"a/b","description":"PHP pkg","keywords":["php"]}')!.description).toBe('PHP pkg');
  });
  it('pom.xml', () => {
    const m = parseManifest('pom.xml', '<project><artifactId>jx</artifactId><description>Java lib</description></project>')!;
    expect(m).toMatchObject({ name: 'jx', description: 'Java lib' });
  });
  it('gemspec', () => {
    const m = parseManifest('*.gemspec', 'spec.name = "rb"\n  spec.summary = "Ruby gem"')!;
    expect(m).toMatchObject({ name: 'rb', description: 'Ruby gem' });
  });
  it('pubspec.yaml', () => {
    const m = parseManifest('pubspec.yaml', 'name: dt\ndescription: Dart package\ntopics:\n  - ui\n  - charts\n')!;
    expect(m).toMatchObject({ name: 'dt', description: 'Dart package', keywords: ['ui', 'charts'] });
  });
  it('mix.exs', () => {
    expect(parseManifest('mix.exs', 'app: :ex, description: "Elixir lib"')!).toMatchObject({ name: 'ex', description: 'Elixir lib' });
  });
  it('R DESCRIPTION', () => {
    expect(parseManifest('DESCRIPTION', 'Package: rpk\nTitle: R tools\n')!).toMatchObject({ name: 'rpk', description: 'R tools' });
  });
  it('csproj', () => {
    expect(parseManifest('*.csproj', '<PackageId>cs</PackageId><Description>.NET lib</Description><PackageTags>a;b</PackageTags>')!)
      .toMatchObject({ name: 'cs', description: '.NET lib', keywords: ['a', 'b'] });
  });
  it('bad JSON returns null', () => {
    expect(parseManifest('package.json', '{oops')).toBeNull();
  });
});

describe('install instructions in any language', () => {
  for (const cmd of ['pip install x', 'cargo add x', 'go install x@latest', 'gem install x', 'composer require a/b',
    'dotnet add package X', 'dart pub add x', 'poetry add x', 'pnpm add x', 'docker run x', 'install.packages("x")']) {
    it(cmd, () => expect(INSTALL_RE.test(cmd)).toBe(true));
  }
  it('plain prose does not match', () => expect(INSTALL_RE.test('This library parses text.')).toBe(false));
});

const base = {
  hasReadme: true, readmeWordCount: 600, readmeHasHeadings: true, readmeHasCta: true, hasDemoSection: true,
  hasInstallInstructions: true, readmeHasMultipleHeadingLevels: true, readmeHasFaqSection: false,
  readmeHasMultipleExternalLinks: false, hasLlmsTxt: false, llmsTxtIsThin: false, hasRobotsTxt: false,
  aiCrawlerAccess: [], hasPackageJson: true, packageName: 'x', packageDescription: 'desc', packageHasKeywords: true,
  manifestFile: 'Cargo.toml', isWebsite: false, hasIndexHtml: false, indexHtmlHasTitle: false,
  indexHtmlHasMetaDescription: false, indexHtmlHasOpenGraph: false, indexHtmlHasSchemaMarkup: false,
  hasSrcAppFile: false, hasSrcLayoutFile: false, hasSrcDocumentFile: false, templateHasMetaDescription: false,
  templateHasOpenGraph: false, templateHasSchemaMarkup: false, templateHasCanonical: false,
  hasMetaDescription: false, hasOpenGraph: false, hasSchemaMarkup: false, hasLicense: true, hasContributing: true,
  hasChangelog: true, hasOpenApiSpec: false, detectedFramework: 'Unknown', hasSSR: false, jsRenderingRisk: 'medium',
} as any;

describe('non-website repos are not penalised for website-only checks', () => {
  it('a library scores higher than the same repo treated as a website with no web tags', () => {
    const lib = __test.scoreConversionReadiness(base);
    const site = __test.scoreConversionReadiness({ ...base, isWebsite: true });
    expect(lib).toBeGreaterThan(site);
    expect(__test.scoreAiReadability(base)).toBeGreaterThan(__test.scoreAiReadability({ ...base, isWebsite: true }));
  });
  it('no web-only recommendations for a library', () => {
    const issues = __test.buildRecommendations(base, 'o', 'r').map(r => r.issue).join(' | ');
    expect(issues).not.toMatch(/robots|schema|Meta description|Open Graph/i);
  });
  it('a website still gets web recommendations', () => {
    const issues = __test.buildRecommendations({ ...base, isWebsite: true }, 'o', 'r').map(r => r.issue).join(' | ');
    expect(issues).toMatch(/Meta description/);
  });
  it('install recommendation uses the project language', () => {
    const rec = __test.buildRecommendations({ ...base, hasInstallInstructions: false }, 'o', 'r')
      .find(r => /installation/i.test(r.issue))!;
    expect(rec.artifact!.content).toContain('cargo add x');
  });
  it('missing description recommendation names the right file', () => {
    const rec = __test.buildRecommendations({ ...base, packageDescription: null, manifestFile: 'pyproject.toml' }, 'o', 'r')
      .find(r => r.issue === 'No project description found')!;
    expect(rec.recommendation).toContain('pyproject.toml');
  });
});

describe('website detection and overall', () => {
  it('detects websites', () => {
    const none = { hasIndexHtml: false, hasSrcAppFile: false, hasSrcLayoutFile: false, hasSrcDocumentFile: false, hasSSR: false, framework: 'Unknown' };
    expect(looksLikeWebsite(none)).toBe(false);
    expect(looksLikeWebsite({ ...none, hasIndexHtml: true })).toBe(true);
    expect(looksLikeWebsite({ ...none, framework: 'Next.js' })).toBe(true);
  });
  it('overall is the four core pillars weighted equally', () => {
    expect(computeRepoOverall({ aiReadability: 80, digitalAuthority: 60, conversionReadiness: 70, ragReadiness: 50 })).toBe(65);
  });
});

describe('evidence-based weights for websites', () => {
  const site = { ...base, isWebsite: true, hasRobotsTxt: true };
  it('llms.txt is worth little for a website and is optional', () => {
    const gain = __test.scoreAiReadability({ ...site, hasLlmsTxt: true }) - __test.scoreAiReadability(site);
    expect(gain).toBe(5);
    const rec = __test.buildRecommendations(site, 'o', 'r').find(r => r.issue === 'llms.txt absent')!;
    expect(rec.severity).toBe('low');
    expect(rec.recommendation).toMatch(/Optional/);
  });
  it('llms.txt still matters for a library', () => {
    const gain = __test.scoreAiReadability({ ...base, hasLlmsTxt: true }) - __test.scoreAiReadability(base);
    expect(gain).toBe(15);
  });
  it('rich schema earns more than bare schema', () => {
    const bare = __test.scoreAiReadability({ ...site, hasSchemaMarkup: true });
    const rich = __test.scoreAiReadability({ ...site, hasSchemaMarkup: true, schemaIsRich: true });
    expect(rich - bare).toBe(6);
    const issues = __test.buildRecommendations({ ...site, hasSchemaMarkup: true }, 'o', 'r').map(r => r.issue);
    expect(issues).toContain('Schema markup has few real facts');
  });
  it('counts fact-carrying schema properties', () => {
    expect(schemaFactCount('<script type="application/ld+json">{"@type":"Product","offers":{"price":"10","availability":"InStock"}}</script>')).toBe(3);
    expect(schemaFactCount('<script type="application/ld+json">{"@type":"Organization","name":"x"}</script>')).toBe(0);
    expect(schemaFactCount('no schema, price: 10')).toBe(0);
  });
});

describe('visible facts outweigh markup', () => {
  const site = { ...base, isWebsite: true, hasRobotsTxt: true };
  it('specific facts in the README earn more than rich schema', () => {
    const facts = __test.scoreAiReadability({ ...site, hasSpecificFacts: true }) - __test.scoreAiReadability(site);
    const schema = __test.scoreAiReadability({ ...site, hasSchemaMarkup: true, schemaIsRich: true }) - __test.scoreAiReadability(site);
    expect(facts).toBeGreaterThan(schema);
  });
  it('Open Graph is worth little; cited sources count', () => {
    expect(__test.scoreDigitalAuthority({ ...site, hasOpenGraph: true }) - __test.scoreDigitalAuthority(site)).toBe(3);
    expect(__test.scoreDigitalAuthority({ ...site, readmeHasMultipleExternalLinks: true }) - __test.scoreDigitalAuthority(site)).toBe(7);
  });
  it('every pillar still tops out at 100 for a perfect website', () => {
    const perfect = { ...site, hasLlmsTxt: true, hasSchemaMarkup: true, schemaIsRich: true, hasSpecificFacts: true, templateHasCanonical: true,
      aiCrawlerAccess: [{ crawler: 'GPTBot', access: 'allowed' }, { crawler: 'ClaudeBot', access: 'allowed' }, { crawler: 'Google-Extended', access: 'allowed' }, { crawler: 'PerplexityBot', access: 'allowed' }],
      hasOpenGraph: true, readmeHasMultipleExternalLinks: true, hasOpenApiSpec: true, hasMetaDescription: true, indexHtmlHasTitle: true, hasSrcDocumentFile: true };
    expect(__test.scoreAiReadability(perfect)).toBe(100);
    expect(__test.scoreDigitalAuthority(perfect)).toBe(100);
    expect(__test.scoreProductDiscoverability(perfect)).toBe(100);
  });
});
