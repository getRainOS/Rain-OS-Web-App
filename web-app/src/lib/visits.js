// Where a visitor first came from: a tagged link (?ref=reddit) or the site that
// linked here. Kept in this browser for 30 days so a later signup counts for it.
const KEY = 'rain_os_source';
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

const NAMES = [
  [/(^|\.)reddit\.com$/, 'reddit'], [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'x'], [/(^|\.)google\.[a-z.]+$/, 'google'],
  [/(^|\.)bing\.com$/, 'bing'], [/(^|\.)(chatgpt\.com|openai\.com)$/, 'chatgpt'], [/(^|\.)perplexity\.ai$/, 'perplexity'],
  [/(^|\.)claude\.ai$/, 'claude'], [/(^|\.)discord(app)?\.com$/, 'discord'],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, 'linkedin'],
];

export function sourceFrom(search, referrer, ownHost) {
  const params = new URLSearchParams(search);
  const tag = params.get('ref') || params.get('utm_source');
  if (tag && /^[a-z0-9.-]{1,40}$/i.test(tag)) return tag.toLowerCase();
  let host = '';
  try { host = new URL(referrer).hostname.toLowerCase(); } catch { return 'direct'; }
  if (host === ownHost || host.endsWith('getrainos.com')) return 'direct';
  if (host === 'gemini.google.com') return 'gemini';
  return NAMES.find(([re]) => re.test(host))?.[1] || host.replace(/^www\./, '').slice(0, 40);
}

export function getSource() {
  const now = sourceFrom(window.location.search, document.referrer, window.location.hostname);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved?.source && Date.now() - saved.at < KEEP_MS && (now === 'direct' || saved.source !== 'direct')) return saved.source;
    localStorage.setItem(KEY, JSON.stringify({ source: now, at: Date.now() }));
  } catch { /* storage blocked */ }
  return now;
}
