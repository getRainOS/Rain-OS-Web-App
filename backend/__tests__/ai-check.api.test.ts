import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import express from 'express';
import request from 'supertest';

const pages: Record<string, { body: string; type?: string; status?: number }> = {};
const safeFetch = vi.fn(async (u: string) => {
  const p = pages[u];
  if (!p) return new Response('', { status: 404 });
  return new Response(p.body, { status: p.status ?? 200, headers: { 'content-type': p.type ?? 'text/html' } });
});
const assertPublicHttpUrl = vi.fn(async (u: string) => new URL(u));
vi.mock('../services/safeFetch', () => ({
  safeFetch: (u: string) => safeFetch(u),
  assertPublicHttpUrl: (u: string) => assertPublicHttpUrl(u),
}));
vi.mock('../services/dbService', () => ({ findUserByApiKey: vi.fn(), incrementUsageAndSaveAnalysis: vi.fn() }));
vi.mock('../services/geminiService', () => ({ analyzeContent: vi.fn() }));

vi.mock('../services/db', () => ({ pool: { query: vi.fn() } }));
const countSite = vi.fn();
vi.mock('../services/siteCounts', async () => ({
  ...(await vi.importActual<typeof import('../services/siteCounts')>('../services/siteCounts')),
  countSite: (...a: unknown[]) => countSite(...a),
}));

let app: express.Express;
beforeAll(async () => {
  const mod = await import('../api/ai-check');
  app = express();
  app.use(express.json());
  app.post('/check', mod.default);
  app.post('/limited', mod.aiCheckLimiter, mod.default);
});
beforeEach(() => { for (const k of Object.keys(pages)) delete pages[k]; });

const SHELL = '<html><head><title>App</title></head><body><div id="root"></div><script type="module" src="/a.js"></script></body></html>';
const check = (body: object) => request(app).post('/check').send(body);

describe('POST /api/public/ai-check', () => {
  it('says an empty app page is empty', async () => {
    pages['https://a.test'] = { body: SHELL };
    const { status, body } = await check({ url: 'a.test' });
    expect(status).toBe(200);
    expect(body).toMatchObject({ verdict: 'empty', words: 0, sample: '', checks: { title: true, description: false, heading: false, indexable: true } });
  });

  it("says it can't tell for a page Lovable may host", async () => {
    pages['https://b.lovable.app'] = { body: SHELL };
    const { body } = await check({ url: 'https://b.lovable.app' });
    expect(body).toMatchObject({ verdict: 'unsure', builder: 'Lovable' });
  });

  it('shows the text of a readable page, with words kept apart, and names blocked crawlers', async () => {
    pages['https://c.test'] = { body: `<html><head><title>C</title><meta name="description" content="d"></head><body><h1>Hello</h1><p>${'word '.repeat(80)}</p></body></html>` };
    pages['https://c.test/robots.txt'] = { body: 'User-agent: OAI-SearchBot\nUser-agent: GPTBot\nDisallow: /', type: 'text/plain' };
    const { body } = await check({ url: 'c.test' });
    expect(body.verdict).toBe('readable');
    expect(body.sample).toMatch(/^Hello word/);
    expect(body.blockedCrawlers).toEqual(['OAI-SearchBot (ChatGPT search)']);
  });

  it('calls a short plain page thin, not empty', async () => {
    pages['https://d.test'] = { body: '<html><body><p>Coming soon</p></body></html>' };
    expect((await check({ url: 'd.test' })).body.verdict).toBe('thin');
  });

  it('refuses addresses that are not public websites, without details', async () => {
    assertPublicHttpUrl.mockRejectedValueOnce(new Error('internal detail'));
    const { status, body } = await check({ url: 'localhost' });
    expect(status).toBe(400);
    expect(body.message).not.toMatch(/internal detail/);
  });

  it('refuses a missing address and a file that is not a page', async () => {
    expect((await check({})).status).toBe(400);
    pages['https://e.test/x.pdf'] = { body: '%PDF', type: 'application/pdf' };
    expect((await check({ url: 'https://e.test/x.pdf' })).body.error).toBe('not_a_page');
  });

  it('counts the result and source, never the address', async () => {
    countSite.mockClear();
    pages['https://f.test'] = { body: SHELL };
    await check({ url: 'f.test', source: 'Reddit' });
    await check({ url: 'f.test', source: 'bad source\n!' });
    expect(countSite.mock.calls).toEqual([['check', 'empty', 'reddit'], ['check', 'empty', 'direct']]);
  });

  it('limits repeated checks from one visitor', async () => {
    let last = 200;
    for (let i = 0; i < 16; i++) last = (await request(app).post('/limited').send({})).status;
    expect(last).toBe(429);
  });
});
