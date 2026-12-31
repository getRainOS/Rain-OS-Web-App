import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyzeRepo, findWebRoot, GithubError } from '../services/repoAnalysisService';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

// A pretend GitHub holding one repo. Records every file that is asked for.
function github(files: Record<string, string>, opts: { fail?: Record<string, number> } = {}) {
  const asked: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    const path = decodeURIComponent(input.replace('https://api.github.com/repos/me/app', ''));
    for (const [part, status] of Object.entries(opts.fail ?? {})) if (path.includes(part)) return json({}, status);
    if (path === '') return opts.fail?.repo ? json({}, opts.fail.repo) : json({ default_branch: 'main', description: 'An app', stargazers_count: 1 });
    if (path.startsWith('/git/trees')) return json({ tree: Object.keys(files).map(p => ({ path: p, type: 'blob' })), truncated: false });
    const file = path.replace('/contents/', '');
    asked.push(file);
    return file in files ? json({ encoding: 'base64', content: Buffer.from(files[file]).toString('base64') }) : json({}, 404);
  }));
  return asked;
}
const scan = () => analyzeRepo('me', 'app', 't');
const issues = async () => (await scan()).recommendations.map(r => r.issue);
const pkg = (deps: Record<string, string>, scripts = {}) => JSON.stringify({ name: 'app', dependencies: deps, scripts });

afterEach(() => vi.unstubAllGlobals());

describe('repo scan', () => {
  it.each([401, 403, 429, 500])('stops instead of scoring when GitHub answers %i', async status => {
    vi.stubGlobal('fetch', vi.fn(async () => json({}, status)));
    await expect(scan()).rejects.toMatchObject({ status });
  });

  it('says a missing repo is missing', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({}, 404)));
    await expect(scan()).rejects.toMatchObject(new GithubError(404));
  });

  it('stops when a file that exists cannot be read', async () => {
    github({ 'README.md': '# App' }, { fail: { 'contents/README.md': 403 } });
    await expect(scan()).rejects.toBeInstanceOf(GithubError);
  });

  it('only asks for files the repo has', async () => {
    const asked = github({ 'README.md': '# App', 'package.json': pkg({ next: '15' }), 'src/secret.ts': 'x' });
    await scan();
    expect(new Set(asked)).toEqual(new Set(['README.md', 'package.json']));
  });

  it('puts the empty-page warning first for an app drawn in the browser', async () => {
    github({ 'package.json': pkg({ react: '18' }), 'index.html': '<title>x</title>', 'src/App.tsx': 'x' });
    expect((await issues())[0]).toBe('Pages may arrive empty for AI crawlers');
  });

  it.each([
    ['a build-time prerender step', pkg({ react: '18' }, { build: 'vite build && node scripts/prerender.mjs' })],
    ['TanStack Start', pkg({ react: '19', '@tanstack/react-start': '1' })],
    ['Next.js', pkg({ react: '19', next: '15' })],
  ])('does not warn about %s', async (_name, text) => {
    github({ 'package.json': text, 'index.html': '<title>x</title>' });
    expect(await issues()).not.toContain('Pages may arrive empty for AI crawlers');
  });

  it('finds the website in a folder of its own', async () => {
    github({
      'package.json': pkg({}), 'backend/package.json': pkg({ express: '4' }),
      'web-app/package.json': pkg({ react: '18' }), 'web-app/index.html': '<meta name="description" content="x">', 'web-app/public/robots.txt': 'User-agent: *\nAllow: /',
    });
    const { signals } = await scan();
    expect(signals).toMatchObject({ isWebsite: true, detectedFramework: 'React (SPA)', hasRobotsTxt: true, hasMetaDescription: true });
  });

  it('ignores example folders when looking for the website', () => {
    expect(findWebRoot(['package.json', 'src/index.ts', 'examples/a/package.json', 'examples/a/index.html'])).toBe('');
  });

  it('reads the description from a Next.js metadata export', async () => {
    github({ 'package.json': pkg({ next: '15' }), 'app/layout.tsx': "export const metadata: Metadata = { title: 'A', description: 'B', openGraph: { title: 'A' } }" });
    const list = await issues();
    expect(list.some(i => i.startsWith('Meta description missing') || i.startsWith('Open Graph'))).toBe(false);
  });
});
