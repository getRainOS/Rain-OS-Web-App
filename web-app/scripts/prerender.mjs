// Runs after the Vite builds. Writes each public page to its own HTML file with
// its text, title and description in place, so crawlers that don't run
// JavaScript can read it. App pages use app.html, the empty starting page.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssr = path.join(root, 'dist-ssr');
const MIN_TEXT = 300; // fewer characters than this means the page didn't render

const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function swap(html, find, replacement) {
  if (html.split(find).length !== 2) throw new Error(`prerender: expected one match for ${find}`);
  return html.replace(find, () => replacement);
}

// The pages ask browser storage whether someone is signed in. Here, nobody is.
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null }, configurable: true });

const { PUBLIC_PATHS, SITE, getPageMeta, render } = await import(pathToFileURL(path.join(ssr, 'entry-prerender.mjs')).href);
const shell = await readFile(path.join(dist, 'index.html'), 'utf8');
await writeFile(path.join(dist, 'app.html'), shell);

const title = shell.match(/<title>.*?<\/title>/s)[0];
const description = shell.match(/<meta name="description"[^>]*>/)[0];

// What Reddit, X, Discord and Slack show when someone shares the link.
function shareTags(route, meta) {
  const checker = route === '/ai-check' || route === '/vibe-coders';
  const tags = [
    ['property', 'og:site_name', 'rain OS'],
    ['property', 'og:type', route.startsWith('/blog/') ? 'article' : 'website'],
    ['property', 'og:title', meta.title],
    ['property', 'og:description', meta.description],
    ['property', 'og:url', meta.url],
    ['property', 'og:image', `${SITE}/images/${checker ? 'share-ai-check.png' : 'share.png'}`],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', checker ? 'Can AI read your site? Free check from rain OS' : 'Are you invisible to AI? rain OS'],
    ['name', 'twitter:card', 'summary_large_image'],
  ];
  return tags.map(([key, name, value]) => `\n    <meta ${key}="${name}" content="${esc(value)}" />`).join('');
}

for (const route of PUBLIC_PATHS) {
  const meta = getPageMeta(route);
  // Entrance animations start invisible. Without JavaScript they never run.
  const body = render(route).replace(/style="[^"]*"/g, s => s.replace(/(^style="|;)opacity:0(?=;|")/g, '$1opacity:1'));
  const text = body.replace(/<(style|script)[^>]*>.*?<\/\1>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length < MIN_TEXT) throw new Error(`prerender: ${route} has only ${text.length} characters of text`);

  let html = swap(shell, title, `<title>${esc(meta.title)}</title>\n    <link rel="canonical" href="${esc(meta.url)}" />${shareTags(route, meta)}`);
  html = swap(html, description, `<meta name="description" content="${esc(meta.description)}" />`);
  html = swap(html, '<div id="root"></div>', `<div id="root" data-prerendered>${body}</div>`);

  const file = path.join(dist, route, 'index.html');
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
}

// Built from the same list, so a new page can't be left out of the sitemap.
const urls = PUBLIC_PATHS.map(route => `  <url><loc>${esc(getPageMeta(route).url)}</loc></url>`).join('\n');
await writeFile(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);

await rm(ssr, { recursive: true, force: true });
console.log(`prerender: wrote ${PUBLIC_PATHS.length} pages`);
