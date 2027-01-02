// services/searchPreview.ts — how a page is likely to look in Google results,
// read from its own HTML. Google can rewrite any of this, so it is a preview
// of what the page asks for, not of what Google shows today.
import type { CheerioAPI } from 'cheerio';

export interface SearchPreview {
  title: string;
  description: string;
  siteName: string | null;
  tips: string[];
}

// Roughly where Google cuts a title or description off.
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;
const clean = (s: string | undefined) => (s || '').replace(/\s+/g, ' ').trim();

// The name in WebSite structured data, which Google trusts most, then og:site_name.
export function findSiteName($: CheerioAPI): { name: string | null; fromData: boolean } {
  let name: string | null = null;
  const look = (node: any, depth = 0): void => {
    if (name || !node || typeof node !== 'object' || depth > 6) return;
    if (Array.isArray(node)) return node.forEach(n => look(n, depth + 1));
    if ([node['@type']].flat().includes('WebSite') && typeof node.name === 'string') name = clean(node.name) || null;
    if (node['@graph']) look(node['@graph'], depth + 1);
  };
  $('script[type="application/ld+json"]').each((_, el) => {
    try { look(JSON.parse($(el).text())); } catch { /* broken structured data */ }
  });
  if (name) return { name, fromData: true };
  return { name: clean($('meta[property="og:site_name"]').attr('content')) || null, fromData: false };
}

// The same name written with different capitals, e.g. "rain OS" beside "Rain OS".
export function otherSpelling(name: string, text: string): string | null {
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}.])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu');
  return (text.match(pattern) || []).find(m => m !== name) ?? null;
}

// Rules that stop search engines quoting the page. Google needs to be able to
// show a snippet before it can use a page in its AI answers.
export function snippetBlocked($: CheerioAPI): boolean {
  return ['robots', 'googlebot'].some(n => {
    const rule = $(`meta[name="${n}" i]`).attr('content') || '';
    return /nosnippet/i.test(rule) || /max-snippet\s*:\s*0(?!\d)/i.test(rule);
  });
}

// Google reads the site name from the homepage only, so that tip is for homepages.
export function searchPreview($: CheerioAPI, isHomepage = true): SearchPreview {
  const title = clean($('head title').first().text());
  const description = clean($('meta[name="description" i]').attr('content'));
  const { name, fromData } = findSiteName($);
  const tips: string[] = [];

  if (!title) tips.push('Add a page title. Without one, Google makes one up from your page.');
  else if (title.length > TITLE_MAX) tips.push(`Your title is ${title.length} characters, so the end may be cut off. Put the important words first and aim for ${TITLE_MAX} or fewer.`);
  if (!description) tips.push('Add a description. Without one, Google picks its own lines from your page.');
  else if (description.length > DESCRIPTION_MAX) tips.push(`Your description is ${description.length} characters, so the end may be cut off. Aim for ${DESCRIPTION_MAX} or fewer.`);
  if (!fromData && isHomepage) tips.push('Tell Google your site\'s name with WebSite structured data on your homepage. Otherwise it may show your web address instead.');
  if (name) {
    const other = otherSpelling(name, `${title} \n ${description}`);
    if (other) tips.push(`Your name is written two ways: "${name}" and "${other}". Pick one and use it everywhere.`);
  }
  return { title: title.slice(0, 200), description: description.slice(0, 400), siteName: name?.slice(0, 80) ?? null, tips };
}
