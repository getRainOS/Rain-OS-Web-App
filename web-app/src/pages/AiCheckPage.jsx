import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, X } from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';
import SiteFooter from '@/components/marketing/SiteFooter';
import { api, getApiKey } from '../api/client.js';
import { emptyPagePrompt } from '../lib/emptyPageFix.js';
import { getSource } from '../lib/visits.js';
import { savePendingScan } from '../lib/pendingScan.js';

const VERDICTS = {
  readable: {
    title: 'Yes. AI crawlers can read this page.',
    body: r => `We got ${r.words.toLocaleString()} words without running any JavaScript.`,
  },
  thin: {
    title: 'Only a little.',
    body: r => `We got ${r.words.toLocaleString()} ${r.words === 1 ? 'word' : 'words'} without running JavaScript. If your page shows much more than that, the rest is hidden from many AI crawlers.`,
  },
  empty: {
    title: 'Probably not. This page arrives almost empty.',
    body: r => `We got ${r.words.toLocaleString()} ${r.words === 1 ? 'word' : 'words'} without running JavaScript. The rest only appears once JavaScript runs, and many AI crawlers don't run it.`,
  },
  unsure: {
    title: "We can't tell from here.",
    body: r => `We got an almost empty page, but it looks built with ${r.builder}, which can send AI crawlers a ready-made copy we don't get. If ${r.builder} hosts your site, check its SEO settings. If you moved the code to another host, that copy doesn't come with it.`,
  },
};

const FAQ = [
  { q: 'What does this check?', a: 'We load your page once without running JavaScript, the way many AI crawlers do, and show you the text we got. We also look at your title, description, main heading and robots.txt. Then we preview how your page asks to look on Google.' },
  { q: 'My site looks fine in my browser. Why would it be empty?', a: 'Your browser runs JavaScript and draws the page. Many sites made with AI tools send an empty page first and fill it in afterwards. People see the finished page. A crawler that stops at the first step sees nothing.' },
  { q: 'Does this affect sites built with Lovable or Bolt?', a: "It depends on the host. Lovable says apps created since May 13, 2026 send full pages, and older ones it hosts send AI crawlers a ready-made copy. Bolt offers something similar on paid plans. If you exported your code and host it somewhere else, check it here." },
  { q: 'Will passing get me mentioned by ChatGPT?', a: "No one can promise that. Being readable is the first step: AI can't quote a page it can't read." },
  { q: 'Do you save my address?', a: "No. We only keep daily totals of checks, their results and which site visitors came from. If you ask for the full report, your browser remembers the address for a day so you don't have to type it again." },
];

function CheckRow({ ok, children }) {
  return (
    <li className="flex items-start gap-3 text-[15px] text-neutral-300">
      {ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-label="Pass" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-label="Needs fixing" />}
      <span>{children}</span>
    </li>
  );
}

// What the page asks Google to show. Google can change any of it.
function SearchPreview({ search, url }) {
  let host = url;
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { /* shown as typed */ }
  return (
    <div className="mt-8 border-t border-white/10 pt-6">
      <h3 className="font-semibold text-white">How you ask to look on Google</h3>
      <div className="mt-3 rounded-lg border border-white/10 bg-black p-4">
        <p className="text-sm text-neutral-300">{search.siteName || host}</p>
        <p className="break-all text-xs text-neutral-500">{host}</p>
        <p className="mt-2 line-clamp-2 break-words text-lg leading-snug text-[#99c3ff]">{search.title || 'No title'}</p>
        <p className="mt-1 line-clamp-3 break-words text-sm leading-relaxed text-neutral-400">{search.description || 'No description'}</p>
      </div>
      {search.tips.length > 0 ? (
        <ul className="mt-4 space-y-3">{search.tips.map(t => <CheckRow key={t} ok={false}>{t}</CheckRow>)}</ul>
      ) : (
        <ul className="mt-4"><CheckRow ok>Your title, description and name look good</CheckRow></ul>
      )}
      <p className="mt-4 text-sm leading-relaxed text-neutral-500">Google may show something different. After a change, it can take days or weeks to update.</p>
    </div>
  );
}

function Result({ result, onFullReport }) {
  const [copied, setCopied] = useState(false);
  const verdict = VERDICTS[result.verdict];
  const { checks, blockedCrawlers } = result;
  const copy = () => navigator.clipboard.writeText(emptyPagePrompt(result.url)).then(() => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }).catch(() => {});

  return (
    <section aria-live="polite" className="mt-10 rounded-xl border border-white/10 bg-[#0a0a0a] p-6 text-left md:p-8">
      <p className="break-all text-sm text-neutral-500">{result.url}</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white md:text-3xl">{verdict.title}</h2>
      <p className="mt-3 leading-relaxed text-neutral-400">{verdict.body(result)}</p>

      <h3 className="mt-8 text-sm font-semibold text-white">What we could read</h3>
      <p className="mt-2 break-words rounded-lg border border-white/10 bg-black p-4 text-sm leading-relaxed text-neutral-400">
        {result.sample ? `${result.sample}${result.sample.length >= 400 ? '…' : ''}` : 'Nothing. The page had no text.'}
      </p>

      <ul className="mt-6 space-y-3">
        <CheckRow ok={checks.title}>{checks.title ? 'Has a page title' : 'No page title'}</CheckRow>
        <CheckRow ok={checks.description}>{checks.description ? 'Has a meta description' : 'No meta description'}</CheckRow>
        <CheckRow ok={checks.heading}>{checks.heading ? 'Has a main heading' : 'No main heading (h1) without JavaScript'}</CheckRow>
        <CheckRow ok={checks.indexable}>{checks.indexable ? 'Allows search engines to list it' : 'Set to noindex, which tells search engines to leave it out'}</CheckRow>
        {checks.quotable !== undefined && (
          <CheckRow ok={checks.quotable}>{checks.quotable ? 'Allows Google to quote it' : 'Tells Google not to quote it, which also keeps it out of Google\'s AI answers'}</CheckRow>
        )}
        <CheckRow ok={blockedCrawlers.length === 0}>
          {blockedCrawlers.length === 0 ? "robots.txt lets AI search tools in" : `robots.txt blocks ${blockedCrawlers.join(', ')}`}
        </CheckRow>
      </ul>

      {result.search && <SearchPreview search={result.search} url={result.url} />}

      {result.verdict === 'empty' && (
        <div className="mt-8 border-t border-white/10 pt-6">
          <h3 className="font-semibold text-white">Fix it with your AI builder</h3>
          <pre className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/10 bg-black p-4 font-sans text-sm leading-relaxed text-neutral-400">{emptyPagePrompt(result.url)}</pre>
          <button onClick={copy} className="mt-3 h-10 rounded-md border border-white/15 px-5 text-sm font-medium text-white transition-colors hover:bg-white/5">
            {copied ? 'Copied' : 'Copy fix prompt'}
          </button>
        </div>
      )}

      <div className="mt-8 border-t border-white/10 pt-6">
        <h3 className="font-semibold text-white">{result.verdict === 'readable' ? 'Readable is step one. Is it worth quoting?' : 'Want the full picture?'}</h3>
        <p className="mt-2 leading-relaxed text-neutral-400">
          The full report scores your page on what makes AI quote it, with a fix for each gap. It's free with an account: 5 analyses, no credit card.
        </p>
        <button onClick={onFullReport} className="mt-4 inline-flex h-11 items-center gap-2 rounded-md bg-white px-6 text-[15px] font-medium text-black transition-colors hover:bg-neutral-200">
          Get my full report <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

export default function AiCheckPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const sentUrl = location.state?.url || '';
  const started = useRef(false);
  const [url, setUrl] = useState(sentUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // Typed on another page: run it straight away, once. Clearing the state stops
  // a page refresh from running it again.
  useEffect(() => {
    if (!sentUrl || started.current) return;
    started.current = true;
    navigate('.', { replace: true, state: null });
    check();
  }, []);

  async function check(e) {
    e?.preventDefault();
    if (!url.trim() || loading) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await api.aiCheck(url.trim(), getSource());
      setResult(data);
    } catch (err) {
      setError(err.status ? err.message : "We couldn't reach the checker. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fullReport() {
    if (getApiKey()) { navigate(`/url-scanner?url=${encodeURIComponent(result.url)}`); return; }
    savePendingScan(result.url);
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav onGetStartedClick={() => navigate('/login')} onLoginClick={() => navigate('/login?mode=login')} />
      <main className="mx-auto w-full max-w-2xl flex-grow px-6 pb-24 pt-32 md:pt-40">
        <h1 className="text-center text-4xl font-semibold leading-tight tracking-tight text-white md:text-5xl">Can AI read your site?</h1>
        <p className="mx-auto mt-5 max-w-xl text-center text-lg leading-relaxed text-neutral-400">
          Paste your address. We load the page without JavaScript, the way many AI crawlers do, and show you what's left. Free, no signup.
        </p>

        <form onSubmit={check} className="mt-10 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="ai-check-url" className="sr-only">Your web address</label>
          <input
            id="ai-check-url"
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={url}
            onChange={e => setUrl(e.target.value)}
            placeholder="yoursite.com"
            className="h-12 w-full min-w-0 shrink-0 rounded-md sm:w-auto sm:flex-1 sm:shrink border border-white/15 bg-[#0a0a0a] px-4 text-base text-white placeholder:text-neutral-600 focus:border-white/50 focus:outline-none"
          />
          <button type="submit" disabled={loading || !url.trim()} className="h-12 rounded-md bg-white px-6 text-[15px] font-medium text-black transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? 'Checking…' : 'Check my site'}
          </button>
        </form>
        {error && <p role="alert" className="mt-4 text-sm text-red-400">{error}</p>}

        {result && <Result key={result.url} result={result} onFullReport={fullReport} />}

        <section className="mt-20 space-y-8">
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <h2 className="text-lg font-semibold text-white">{q}</h2>
              <p className="mt-2 leading-relaxed text-neutral-400">{a}</p>
            </div>
          ))}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
