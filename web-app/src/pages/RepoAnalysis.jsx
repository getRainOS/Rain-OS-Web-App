import PastAnalyses from '../components/PastAnalyses.jsx';
import { useState, useEffect } from 'react';
import Select from '../components/Select.jsx';
import { useLocation, Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApp } from '../context/AppContext.jsx';
import PillarScores from '../components/PillarScores.jsx';
import ArtifactBlock from '../components/ArtifactBlock.jsx';
import GithubPushPanel from '../components/GithubPushPanel.jsx';
import { Wand2 } from 'lucide-react';
import CheckProgress from '../components/CheckProgress.jsx';
import PageHeader from '../components/PageHeader.jsx';
import styles from './RepoAnalysis.module.css';

// Hex literals, not var(--green)/var(--yellow)/var(--red): the jsRiskBanner
// style below appends a hex alpha suffix ("18") to build a tinted
// background, which only works with a literal hex string. Values match the
// --green/--yellow/--red tokens in index.css exactly.
const JS_RISK_COLORS = { low: '#4ade80', medium: '#fbbf24', high: '#f87171' };
const JS_RISK_LABELS = {
  low: 'Low JS-Rendering Risk — site is SSR/SSG; AI crawlers can read your content',
  medium: 'Medium JS-Rendering Risk — some server-side rendering detected; spot-check with Check a Web Page',
  high: 'High JS-Rendering Risk — SPA detected with no SSR. AI crawlers may miss your content',
};

function formatUpdatedAt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

const PLATFORMS = [
  { value: 'bolt', label: 'Bolt' },
  { value: 'lovable', label: 'Lovable' },
  { value: 'cursor', label: 'Cursor' },
  { value: 'v0', label: 'v0 by Vercel' },
  { value: 'replit', label: 'Replit' },
  { value: 'windsurf', label: 'Windsurf' },
  { value: 'base44', label: 'Base44' },
  { value: 'tempo', label: 'Tempo' },
  { value: 'framer', label: 'Framer' },
  { value: 'webflow', label: 'Webflow' },
  { value: 'generic', label: 'Other / Generic' },
];

function buildFixPrompt(platform, result, repoUrl) {
  const { signals, recommendations = [], overallScore } = result || {};
  const detectedFramework = signals?.detectedFramework;
  const platformName = PLATFORMS.find(p => p.value === platform)?.label || platform;

  // Source issues + artifacts from the backend's recommendation engine
  // (services/repoAnalysisService.ts) instead of re-deriving them from raw
  // signals here — keeps severity and generated file content in sync with
  // the server, rather than two implementations drifting apart.
  const issues = recommendations.map(r => `- [${r.severity}] ${r.issue} — ${r.recommendation}`);
  const artifacts = recommendations
    .filter(r => r.artifact)
    .map(r => `${r.artifact.filename || r.artifact.type}:\n${r.artifact.content}`);

  // Framework-specific notes — matched against the real DetectedFramework
  // enum values from repoAnalysisService.ts (previously checked 'React' /
  // 'Vite' / 'Vue', which never matched the actual 'React (SPA)' / 'Vue (SPA)'
  // values the backend returns, so this advice never fired for SPA users).
  let frameworkNote = '';
  if (detectedFramework) {
    frameworkNote = `\nDetected framework: ${detectedFramework}. `;
    if (['React (SPA)', 'Vue (SPA)', 'Angular', 'Svelte'].includes(detectedFramework)) {
      frameworkNote += 'Since this is a client-side SPA, consider adding prerendering (e.g., Vite-plugin-ssr, Astro, or Next.js SSR) so AI crawlers see content without running JavaScript.';
    } else if (['Next.js', 'Astro', 'Nuxt', 'SvelteKit', 'Remix', 'TanStack Start', 'React Router'].includes(detectedFramework)) {
      frameworkNote += 'Good — this framework supports server-side rendering, which helps AI crawlers read your content.';
    }
  }

  const scoreNote = overallScore ? `Current Rain OS AI Readability Score: ${overallScore}/100.` : '';

  const prompt = `You are the AI assistant inside ${platformName}. I have a project at ${repoUrl || 'this repo'} that I built with your platform.

I ran an AI Readability scan and found the following issues that prevent ChatGPT, Gemini, and Perplexity from discovering and citing my site. Higher-severity items matter most:

${issues.join('\n') || '- No critical issues found — consider adding specific facts (prices, numbers, dates) to the page text'}
${frameworkNote}
${scoreNote}

Please make only the specific changes listed below — don't refactor, restructure, or modify any other part of the project, and don't change existing functionality, styling, or content beyond what's needed for each fix.

Where you need to create new files, generate the content and tell me which files to create. Where existing files need edits, show me the exact changes to make.

${artifacts.length > 0 ? 'Here are file contents you can use:\n\n' + artifacts.join('\n\n') : ''}

Respond with:
1. A summary of what you're changing and why
2. File-by-file instructions (create / edit / replace)
3. Any code snippets I should paste directly`;

  return prompt;
}

function FixPromptGenerator({ result, repoUrl }) {
  const [platform, setPlatform] = useState('');
  const [copied, setCopied] = useState(false);
  if (!result) return null;

  const prompt = platform ? buildFixPrompt(platform, result, repoUrl) : '';

  function handleCopy() {
    if (!prompt) return;
    navigator.clipboard.writeText(prompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className={`card ${styles.fixPromptCard}`}>
      <h3 className={styles.sectionTitle}>
        <Wand2 size={16} style={{ marginRight: 8, verticalAlign: '-2px' }} aria-hidden="true" /> Fix with AI
      </h3>
      <p className={styles.fixPromptDesc}>
        Pick your vibe platform and get a prompt you can paste straight into its AI assistant. It will fix the exact issues we found — no manual editing required.
      </p>

      <div className={styles.platformRow}>
        <Select
          className={styles.platformSelect}
          value={platform}
          onChange={v => { setPlatform(v); setCopied(false); }}
          placeholder="Select your platform..."
          ariaLabel="Your platform"
          options={PLATFORMS.map(p => ({ value: p.value, label: p.label }))}
        />
        <button
          className="btn btn-primary"
          disabled={!prompt}
          onClick={handleCopy}
        >
          {copied ? 'Copied!' : 'Copy prompt'}
        </button>
      </div>

      {platform && (
        <div className={styles.promptPreview}>
          <pre className={styles.promptCode}>{prompt}</pre>
        </div>
      )}
    </div>
  );
}

const GH = 'https://github.com/';
// The field starts as "https://github.com/", so people only type owner/repo.
// Pasting a full URL, or github.com/owner/repo, still works.
const toGithubUrl = (raw) => GH + (raw || '').trim().replace(/^https?:\/\//i, '').replace(/^(www\.)?github\.com\/?/i, '');

export default function RepoAnalysis() {
  const { user, userLane, refreshUser } = useApp();
  const location = useLocation();
  const [repos, setRepos] = useState([]);
  const [connected, setConnected] = useState(false);
  const [reposLoading, setReposLoading] = useState(true);
  const [repoUrl, setRepoUrl] = useState(GH);
  const [expired, setExpired] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [result, setResult] = useState(null);
  const [connectSuccess, setConnectSuccess] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState('');

  const connectCopy = userLane === 'developers'
    ? { title: 'See your codebase through an AI agent\'s eyes', desc: "Link your GitHub account to fetch source files (package.json, index.html, llms.txt, robots.txt) and score your docs and app structure against all 5 AEO pillars. This is the only way to analyze JavaScript-rendered apps." }
    : userLane === 'vibe_coders'
    ? { title: 'Analyze the app you just shipped', desc: "Link your GitHub account to pull your repo's source directly — package.json, index.html, llms.txt — and score it before AI tools try to read it. Catches JS-rendered pages that a plain URL scan can't see." }
    : userLane === 'product_sellers'
    ? { title: 'Check what AI shopping agents can see in your storefront code', desc: "Link your GitHub account to fetch source files from your storefront repo and score product discoverability signals AI shopping assistants rely on. This is the only way to analyze JavaScript-rendered storefronts." }
    : userLane === 'local_business'
    ? { title: 'Check what AI assistants can see in your site\'s source', desc: "Link your GitHub account to fetch source files from your website repo and score the local-presence signals AI assistants rely on. This is the only way to analyze JavaScript-rendered sites." }
    : { title: "See your codebase through an AI's eyes", desc: "Link your GitHub account to fetch source files (package.json, index.html, llms.txt, robots.txt) and score them against the same pillars AI uses to judge a project. This is the only way to analyze JavaScript-rendered apps." };

  useEffect(() => {
    api.github.repos()
      .then(({ data }) => {
        setConnected(data.connected);
        setRepos(data.repos || []);
        setExpired(data.reason === 'github_token_invalid');
      })
      .catch(() => setConnected(false))
      .finally(() => setReposLoading(false));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('github') !== 'connected') return;
    const login = params.get('login');
    setConnectSuccess(login ? `GitHub connected as @${login}` : 'GitHub connected successfully');
    // Clean the OAuth params out of the URL without reloading
    window.history.replaceState(null, '', window.location.pathname);
    const t = setTimeout(() => setConnectSuccess(''), 6000);
    return () => clearTimeout(t);
  }, [location.search]);

  async function handleAnalyze(e) {
    e.preventDefault();
    if (repoUrl.trim().length <= GH.length) return;
    setAnalyzing(true);
    setError('');
    setErrorCode('');
    setResult(null);
    try {
      const analysisModule = userLane === 'product_sellers' ? 'product_sellers' : userLane === 'developers' ? 'developers' : 'general';
      const { data } = await api.github.analyze(repoUrl.trim(), { module: analysisModule });
      setResult(data);
      refreshUser();
    } catch (err) {
      setError(err.message || 'Analysis failed. Please try again.');
      setErrorCode(err.code || '');
    } finally {
      setAnalyzing(false);
    }
  }

  function handleSelectRepo(repo) {
    setRepoUrl(repo.url);
    setResult(null);
    setError('');
  }

  function handleReset() {
    setResult(null);
    setError('');
  }

  async function handleConnect(switchAccount = false) {
    setConnecting(true);
    setConnectError('');
    try {
      const { data } = await api.github.connect('/repo-analysis', switchAccount);
      if (data?.url) {
        window.location.href = data.url;
      } else {
        setConnectError('Could not start GitHub connection. Please try again.');
        setConnecting(false);
      }
    } catch (err) {
      setConnectError(err.message || 'Could not start GitHub connection. Please try again.');
      setConnecting(false);
    }
  }

  if (reposLoading) {
    return (
      <div className={styles.root}>
        <PageHeader title="GitHub Code Check" subtitle="Connect a GitHub repository and see how easily AI can read and explain your project." />
        <div className={styles.loadingState}>
          <span className="spinner" />
        </div>
      </div>
    );
  }

  const jsRisk = result?.signals?.jsRenderingRisk;
  const framework = result?.signals?.detectedFramework;

  return (
    <div className={`${styles.root} fade-in`}>
      <PageHeader title="GitHub Code Check" subtitle="Connect a GitHub repository and see how easily AI can read and explain your project." />

      {connectSuccess && (
        <div className={styles.connectSuccessBanner}>
          <span>✓</span> {connectSuccess}
        </div>
      )}

      {!connected && (
        <div className={styles.connectCard}>
          <div className={styles.connectIcon}>⊕</div>
          <h2 className={styles.connectTitle}>{connectCopy.title}</h2>
          <p className={styles.connectDesc}>{connectCopy.desc}</p>
          {connectError && <p style={{ color: 'var(--red)', fontSize: 13, marginBottom: 8 }}>{connectError}</p>}
          <button
            className="btn btn-primary"
            onClick={() => handleConnect(false)}
            disabled={connecting}
            style={{ opacity: connecting ? 0.6 : 1 }}
          >
            {connecting ? 'Connecting…' : 'Connect GitHub →'}
          </button>
          {expired && (
            <p className={styles.accountHint}>Your GitHub connection expired or lost access, so please connect again.</p>
          )}
          <p className={styles.accountHint}>
            Signed in to the wrong GitHub account?{' '}
            <button type="button" className={styles.linkBtn} onClick={() => handleConnect(true)} disabled={connecting}>
              Choose a different account
            </button>
          </p>
        </div>
      )}

      {connected && (
        <>
          <div className={styles.accountBar}>
            <span>{user?.githubLogin ? <>Connected as <strong>@{user.githubLogin}</strong></> : 'GitHub connected'}</span>
            <span className={styles.accountBarActions}>
              <button type="button" className={styles.linkBtn} onClick={() => handleConnect(true)} disabled={connecting}>
                Switch GitHub account
              </button>
              <Link to="/settings" className={styles.linkBtn}>Manage</Link>
            </span>
          </div>
          {repos.length > 0 && !result && (
            <div className={`card ${styles.repoListCard}`}>
              <h3 className={styles.sectionTitle}>Your Repositories</h3>
              <p className={styles.repoListHint}>Select a repository to auto-fill the URL below</p>
              <div className={styles.repoList}>
                {repos.map(repo => (
                  <button
                    key={repo.id}
                    className={`${styles.repoItem} ${repoUrl === repo.url ? styles.repoItemActive : ''}`}
                    onClick={() => handleSelectRepo(repo)}
                  >
                    <div className={styles.repoItemLeft}>
                      <span className={styles.repoName}>{repo.name}</span>
                      {repo.private && <span className={styles.privateBadge}>Private</span>}
                      {repo.language && <span className={styles.langBadge}>{repo.language}</span>}
                    </div>
                    <div className={styles.repoMeta}>
                      {repo.description && <span className={styles.repoDesc}>{repo.description}</span>}
                      <div className={styles.repoMetaRow}>
                        <span className={styles.repoStars}>★ {repo.stars}</span>
                        {repo.updatedAt && (
                          <span className={styles.repoUpdated}>Updated {formatUpdatedAt(repo.updatedAt)}</span>
                        )}
                        {repo.homepage && (
                          <a
                            href={repo.homepage}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.repoHomepage}
                            onClick={e => e.stopPropagation()}
                          >
                            ↗ Site
                          </a>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleAnalyze} className={styles.form}>
            <div className={styles.inputRow}>
              <input
                type="text"
                inputMode="url"
                spellCheck={false}
                autoComplete="off"
                className={styles.urlInput}
                placeholder="owner/repository"
                value={repoUrl}
                onChange={e => setRepoUrl(toGithubUrl(e.target.value))}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={analyzing || repoUrl.trim().length <= GH.length}
              >
                {analyzing ? 'Analyzing…' : '⊕ Analyze Repo'}
              </button>
            </div>
            {error && (
              <p className={styles.error}>
                {error}
                {errorCode === 'token_invalid' && (
                  <> <Link to="/settings" className={styles.inlineLink}>Go to Settings →</Link></>
                )}
              </p>
            )}
          </form>

          {analyzing && (
            <div style={{ marginTop: 20 }}>
              <CheckProgress
                title="Analyzing your repository"
                skeleton="report"
                steps={[
                  { label: 'Fetching files from GitHub', ms: 3000 },
                  { label: 'Checking structure and crawler access', ms: 4000 },
                  { label: 'Scoring each pillar', ms: 8000 },
                  { label: 'Writing your fixes' },
                ]}
              />
            </div>
          )}
        </>
      )}

      {result && (
        <div className={`${styles.results} fade-in`}>
          <div className={styles.resultsHeader}>
            <div>
              <h2 className={styles.resultsTitle}>Analysis Results</h2>
              <a
                href={result.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.resultsUrl}
              >
                {result.owner}/{result.repo}
              </a>
              {result.description && (
                <p className={styles.repoDescription}>{result.description}</p>
              )}
            </div>
            <button onClick={handleReset} className="btn btn-ghost">
              ← New Analysis
            </button>
          </div>

          {/* Framework Detection + JS-Rendering Risk Banner */}
          <div className={styles.frameworkRow}>
            {framework && framework !== 'Unknown' && (
              <div className={styles.frameworkBadge}>
                <span className={styles.frameworkLabel}>Framework</span>
                <span className={styles.frameworkValue}>{framework}</span>
                {result.signals.hasSSR && <span className={styles.ssrTag}>SSR</span>}
              </div>
            )}
            {jsRisk && (
              <div
                className={styles.jsRiskBanner}
                style={{ borderColor: JS_RISK_COLORS[jsRisk], background: `${JS_RISK_COLORS[jsRisk]}18` }}
              >
                <span
                  className={styles.jsRiskDot}
                  style={{ background: JS_RISK_COLORS[jsRisk] }}
                />
                <span className={styles.jsRiskText} style={{ color: JS_RISK_COLORS[jsRisk] }}>
                  {jsRisk.charAt(0).toUpperCase() + jsRisk.slice(1)} JS-Rendering Risk
                </span>
                <span className={styles.jsRiskDesc}>{JS_RISK_LABELS[jsRisk]}</span>
              </div>
            )}
          </div>

          <PillarScores result={{ pillarScores: result.pillarScores, overallScore: result.overallScore, signals: result.signals }} lane={userLane} />

          <div className={`card ${styles.signalsCard}`}>
            <h3 className={styles.sectionTitle}>Source Code Signals</h3>
            <div className={styles.signalGrid}>
              {[
                { label: 'README.md', pass: result.signals.hasReadme },
                { label: 'README has headings', pass: result.signals.readmeHasHeadings },
                { label: 'README has CTA', pass: result.signals.readmeHasCta },
                { label: 'Install instructions', pass: result.signals.hasInstallInstructions },
                { label: 'Demo / screenshots', pass: result.signals.hasDemoSection },
                { label: 'llms.txt (optional)', pass: result.signals.hasLlmsTxt },
                { label: 'robots.txt', pass: result.signals.hasRobotsTxt },
                { label: 'AI crawlers allowed', pass: result.signals.robotsTxtAllowsAiCrawlers },
                { label: 'index.html title', pass: result.signals.indexHtmlHasTitle },
                { label: 'Meta description (any)', pass: result.signals.hasMetaDescription },
                { label: 'Open Graph tags (link previews)', pass: result.signals.hasOpenGraph },
                { label: 'JSON-LD schema (any)', pass: result.signals.hasSchemaMarkup },
                { label: 'Canonical URL in template', pass: result.signals.templateHasCanonical },
                { label: 'LICENSE file', pass: result.signals.hasLicense },
                { label: 'package.json description', pass: !!result.signals.packageDescription },
                { label: 'package.json keywords', pass: result.signals.packageHasKeywords },
                { label: 'OpenAPI spec', pass: result.signals.hasOpenApiSpec },
                { label: 'App entry file (src/App)', pass: result.signals.hasSrcAppFile },
                { label: 'Layout / _document template', pass: result.signals.hasSrcLayoutFile || result.signals.hasSrcDocumentFile },
              ].map((s, i) => (
                <div key={i} className={styles.signal}>
                  <span
                    className={styles.signalDot}
                    style={{
                      background: s.pass ? 'var(--green)' : 'var(--red)',
                    }}
                  />
                  <span className={styles.signalName}>{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          {result.recommendations?.length > 0 && (
            <div className={`card ${styles.recoCard}`}>
              <h3 className={styles.sectionTitle}>Recommendations</h3>
              <ul className={styles.recoList}>
                {result.recommendations.map((r, i) => (
                  <li key={i} className={styles.recoItem}>
                    <span className={styles.recoNum}>{i + 1}</span>
                    <div className={styles.recoContent}>
                      <div className={styles.recoHeader}>
                        <span className={`${styles.recoSeverity} ${styles[`sev_${r.severity}`]}`}>
                          {r.severity}
                        </span>
                        <strong className={styles.recoIssue}>{r.issue}</strong>
                      </div>
                      <p className={styles.recoText}>{r.recommendation}</p>
                      {r.artifact && <ArtifactBlock artifact={r.artifact} />}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ─── Push fixes directly to GitHub ─── */}
          <GithubPushPanel
            fixableArtifacts={(result.recommendations || []).filter((r) => r?.artifact).map((r) => r.artifact)}
            scannedUrl={repoUrl}
            returnTo="/repo-analysis"
            knownRepo={result.owner && result.repo ? `${result.owner}/${result.repo}` : undefined}
          />

          {/* ─── Fix Prompt Generator ─── */}
          <FixPromptGenerator result={result} repoUrl={repoUrl} />
        </div>
      )}
      <PastAnalyses kind="repo" refreshKey={result} />
    </div>
  );
}
