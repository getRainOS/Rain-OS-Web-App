// api/ai-check.ts — the free "Can AI read your site?" check. Public, no account
// and no AI calls: it loads one page without running JavaScript and reports the
// text it got. Nothing about the page is saved.
import express from 'express';
import * as cheerio from 'cheerio';
import rateLimit from 'express-rate-limit';
import { readWithoutJs } from '../services/urlScanService';
import { blockedFromAnswers, checkAllCrawlers } from '../services/robotsCheck';
import { assertPublicHttpUrl, safeFetch } from '../services/safeFetch';
import { fetchFailureMessage } from './url-scan';
import { searchPreview, snippetBlocked } from '../services/searchPreview';
import { cleanSource, countSite } from '../services/siteCounts';

export const aiCheckLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'rate_limit_exceeded', message: 'That is a lot of checks in a short time. Please try again in ten minutes.' },
});

const MAX_BYTES = 3 * 1024 * 1024;
const SAMPLE_LENGTH = 400;
const USER_AGENT = 'RainOS-Scanner/1.0 (+https://getrainos.com)';

// Anyone can call this, so stop reading very large pages part way.
async function readCapped(res: Response): Promise<string> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel().catch(() => {});
  return Buffer.concat(chunks).toString('utf8');
}

const get = (url: string, ms: number) => safeFetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': USER_AGENT } });

export default async function handler(req: express.Request, res: express.Response) {
  const raw = typeof req.body?.url === 'string' ? req.body.url.trim().slice(0, 2000) : '';
  // Where the visitor came from (?ref=reddit), kept only as a daily total.
  const source = cleanSource(req.body?.source);
  if (!raw) return res.status(400).json({ error: 'bad_request', message: 'Enter a web address to check.' });
  const target = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  try {
    await assertPublicHttpUrl(target);
  } catch {
    return res.status(400).json({ error: 'bad_request', message: "We couldn't find that website. Check the address and try again." });
  }

  let html: string;
  let finalUrl = target;
  try {
    const page = await get(target, 15000);
    if (!page.ok) return res.status(422).json({ error: 'fetch_failed', message: fetchFailureMessage(page.status) });
    if (!/html/i.test(page.headers.get('content-type') || 'text/html')) {
      return res.status(422).json({ error: 'not_a_page', message: "That address isn't a web page. Try your homepage." });
    }
    if (page.url) finalUrl = page.url;
    html = await readCapped(page);
  } catch {
    return res.status(422).json({ error: 'fetch_failed', message: "We couldn't load that page. It may be slow, offline or blocking visits. Try again in a minute." });
  }

  let robots: string | null = null;
  try {
    const r = await get(new URL('/robots.txt', finalUrl).toString(), 5000);
    // Some sites answer every address with their homepage; that isn't a robots.txt.
    if (r.ok && !/html/i.test(r.headers.get('content-type') || '')) robots = await readCapped(r);
  } catch { /* none, or unreachable */ }

  const $ = cheerio.load(html);
  const { text, isEmpty, builderCopy } = readWithoutJs(html, finalUrl);
  const words = text ? text.split(' ').length : 0;
  const verdict = isEmpty ? (builderCopy ? 'unsure' : 'empty') : words < 50 ? 'thin' : 'readable';
  countSite('check', verdict, source);

  return res.status(200).json({
    url: target,
    verdict,
    builder: verdict === 'unsure' ? builderCopy : null,
    words,
    sample: text.slice(0, SAMPLE_LENGTH),
    checks: {
      title: !!$('head title').first().text().trim(),
      description: !!($('meta[name="description"]').attr('content') || '').trim(),
      heading: $('h1').length > 0,
      indexable: !/noindex/i.test($('meta[name="robots"]').attr('content') || ''),
      quotable: !snippetBlocked($),
    },
    search: searchPreview($, new URL(finalUrl).pathname === '/'),
    blockedCrawlers: blockedFromAnswers(checkAllCrawlers(robots)).map(c => `${c.crawler} (${c.feeds})`),
  });
}
