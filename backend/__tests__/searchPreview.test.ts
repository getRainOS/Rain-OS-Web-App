import { describe, it, expect } from 'vitest';
import * as cheerio from 'cheerio';
import { searchPreview, snippetBlocked, otherSpelling } from '../services/searchPreview';

const page = (head: string) => cheerio.load(`<html><head>${head}</head><body><svg><title>icon</title></svg></body></html>`);
const site = (name: string) => `<script type="application/ld+json">{"@graph":[{"@type":"Organization","name":"X"},{"@type":["WebSite"],"name":"${name}"}]}</script>`;

describe('search preview', () => {
  it('has nothing to say about a good page', () => {
    const p = searchPreview(page(`<title>Acme: Bread in Austin</title><meta name="description" content="Fresh bread daily.">${site('Acme')}`));
    expect(p).toEqual({ title: 'Acme: Bread in Austin', description: 'Fresh bread daily.', siteName: 'Acme', tips: [] });
  });
  it('points out missing and overlong text', () => {
    expect(searchPreview(page('')).tips).toHaveLength(3);
    const long = searchPreview(page(`<title>${'a'.repeat(61)}</title><meta name="description" content="${'b'.repeat(161)}">${site('Acme')}`));
    expect(long.tips.map(t => t.match(/\d+/)![0])).toEqual(['61', '161']);
  });
  it('only asks for a site name on the homepage', () => {
    expect(searchPreview(page('<title>T</title><meta name="description" content="D">'), false).tips).toEqual([]);
  });
  it('spots a name written two ways', () => {
    const p = searchPreview(page(`<title>rain OS: See more</title><meta name="description" content="Hi">${site('Rain OS')}`));
    expect(p.tips).toEqual(['Your name is written two ways: "Rain OS" and "rain OS". Pick one and use it everywhere.']);
  });
  it('does not mistake a web address or a longer word for the name', () => {
    expect(otherSpelling('Acme', 'See www.acme.com or acmeville')).toBeNull();
    expect(otherSpelling('C++ (Club)', 'the c++ (club) page')).toBe('c++ (club)');
  });
  it('survives broken structured data and falls back to og:site_name', () => {
    const p = searchPreview(page('<title>T</title><meta name="description" content="D"><meta property="og:site_name" content="Acme"><script type="application/ld+json">{oops</script>'));
    expect(p.siteName).toBe('Acme');
    expect(p.tips).toHaveLength(1);
  });
  it('knows when a page forbids being quoted', () => {
    const r = (c: string, n = 'robots') => snippetBlocked(page(`<meta name="${n}" content="${c}">`));
    expect(r('index, nosnippet')).toBe(true);
    expect(r('max-snippet:0', 'googlebot')).toBe(true);
    expect(r('max-snippet:-1, max-image-preview:large')).toBe(false);
    expect(r('max-snippet:50')).toBe(false);
  });
});
