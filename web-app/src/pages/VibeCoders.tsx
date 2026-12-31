import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CheckCircle2, Check } from 'lucide-react';
import TrackDemo from '../components/marketing/TrackDemo';
import { Link, useNavigate } from 'react-router-dom';
import MarketingNav from '@/components/marketing/MarketingNav';
import VibeWorkflowDiagram from '@/components/VibeWorkflowDiagram';
import SiteFooter from '@/components/marketing/SiteFooter';
import { VibeFAQ } from '@/components/marketing/MarketingComponents';
import { ROTATING_WORDS, repoPillars, vibeSignals, platforms, FIX_PROMPT, URL_FIX_PROMPT, ScoreCard, TerminalLine, TypewriterLine, ScanningDots, useDemoAnimation, DemoHeader, ScoreCards, TerminalPanel, RepoDemo, wait } from '../components/vibe/VibeParts';
export default function VibeCoders() {
  const navigate = useNavigate();
  const [wordIndex, setWordIndex] = useState(0);
  const [siteUrl, setSiteUrl] = useState('');
  const [repoDemoVisible, setRepoDemoVisible] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col min-h-screen relative z-10 selection:bg-white/20">
      <MarketingNav
        light
        onGetStartedClick={() => navigate('/login')}
        onLoginClick={() => navigate('/login?mode=login')}
      />

      <main className="flex-grow">
        {/* Hero */}
        <section className="pt-32 md:pt-44 pb-20 md:pb-28 relative z-10 px-4 md:px-6 overflow-hidden">
          {/* Hero motif: a fine grid, like the one on the homepage, fading out from the top. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.16) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
              backgroundPosition: 'center top',
              maskImage: 'radial-gradient(ellipse 70% 60% at 50% 0%, #000 0%, rgba(0,0,0,0.4) 45%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 0%, #000 0%, rgba(0,0,0,0.4) 45%, transparent 80%)',
            }}
          />
          <div className="relative max-w-4xl mx-auto text-center space-y-8">
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500 mb-5">For vibe coders</p>
              {/* Rotating subheading */}
              <h1 className="mb-5">
                <span
                  className="inline-flex items-center gap-[0.25em] flex-wrap justify-center text-4xl md:text-5xl font-semibold leading-[1.08] text-white"
                  style={{ letterSpacing: '-0.04em', fontFeatureSettings: '"cv11" on, "ss01" on, "calt" on' }}
                >
                  <span>Vibe Coded Your</span>
                  <span className="block sm:inline-block text-white whitespace-nowrap">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={ROTATING_WORDS[wordIndex]}
                        className="inline-block"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3 }}
                      >
                        {ROTATING_WORDS[wordIndex]}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                </span>
              </h1>

              <h2
                className="text-xl md:text-2xl font-semibold leading-snug text-neutral-200 mb-6"
                style={{ letterSpacing: '-0.03em' }}
              >
                Your vibe-coded site may be{' '}
                <span
                  className="text-transparent bg-clip-text"
                  style={{ backgroundImage: 'linear-gradient(135deg, #ffffff, #a3a3a3)' }}
                >
                  invisible to AI.
                </span>
              </h2>

              <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
                Sites built with AI tools can hide their content from AI crawlers.
                Rain OS shows what's missing and how to fix it.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="flex flex-wrap items-center justify-center gap-3"
            >
              {platforms.map((label) => (
                <span
                  key={label}
                  className="px-4 py-1.5 rounded-md text-xs font-semibold"
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    color: '#a3a3a3',
                  }}
                >
                  {label}
                </span>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="flex flex-col items-center gap-4 pt-2"
            >
              <form
                onSubmit={e => { e.preventDefault(); navigate('/ai-check', { state: { url: siteUrl.trim() } }); }}
                className="flex w-full max-w-xl flex-col gap-3 sm:flex-row"
              >
                <label htmlFor="vibe-check-url" className="sr-only">Your web address</label>
                <input
                  id="vibe-check-url"
                  type="text"
                  inputMode="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={siteUrl}
                  onChange={e => setSiteUrl(e.target.value)}
                  placeholder="yoursite.com"
                  className="h-[52px] w-full min-w-0 shrink-0 rounded-xl border border-white/20 bg-[#0a0a0a] px-5 text-base text-white placeholder:text-neutral-500 focus:border-white/60 focus:outline-none sm:w-auto sm:flex-1 sm:shrink"
                />
                <button
                  type="submit"
                  style={{ color: '#000000' }}
                  className="group flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-7 text-[15px] font-bold text-black transition-colors hover:bg-neutral-200"
                >
                  Check my site free
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </form>
              <p className="text-sm text-neutral-400">
                No signup. Takes a few seconds.
              </p>
            </motion.div>
          </div>
        </section>


        {/* The Problem */}
        <section
          className="py-16 px-6 border-t border-white/10"
          
        >
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-14"
            >
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">
                Vibe coding is fast. Being found by AI takes more.
              </h2>
              <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
                When someone asks ChatGPT or Perplexity for a tool like yours, AI can only mention what it can read on your site.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  label: 'The vibe coder trap',
                  body: 'Your site looks finished in Bolt or Lovable. But if its content only appears after JavaScript runs, crawlers may see an almost empty page.',
                  dim: true,
                },
                {
                  label: 'What AI reads',
                  body: "Page titles, meta tags, structured data, robots.txt and the text in your HTML. When these are missing, AI has little to work with.",
                  highlight: true,
                },
                {
                  label: 'The Rain OS fix',
                  body: 'Scan your repo or URL, get a score, then copy a fix prompt made for your builder and paste it in.',
                  dim: false,
                },
              ].map((c, i) => (
                <motion.div
                  key={c.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className={`border-t-2 pt-6 ${c.dim ? 'border-white/10' : c.highlight ? 'border-white/40' : 'border-white'}`}
                >
                  <p className={`text-lg font-bold mb-2 ${c.dim ? 'text-neutral-300' : 'text-white'}`}>{c.label}</p>
                  <p className={`text-base md:text-lg leading-relaxed text-neutral-400`}>{c.body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Repo Scanner Demo */}
        <motion.div
          onViewportEnter={() => setRepoDemoVisible(true)}
          viewport={{ once: true, margin: '-100px' }}
        >
          <RepoDemo isVisible={repoDemoVisible} />
          <div className="-mt-6 flex flex-col items-center gap-3 px-6 pb-20 text-center">
            <p className="text-base text-neutral-400">Code on GitHub? Scan the files AI crawlers and assistants look at first. Free account.</p>
            <button
              onClick={() => navigate('/login')}
              className="group flex items-center gap-2 rounded-xl border border-white/20 px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/5"
            >
              Scan my repo
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </motion.div>

        {/* What We Analyze */}
        <section className="py-24 px-6 border-t border-white/10">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-12"
            >
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">8 signals scored</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">What we analyze in your repo or URL</h2>
              <p className="text-lg md:text-xl text-neutral-400 max-w-xl leading-relaxed">
                Each signal affects how easily AI tools can find, understand and quote your project.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {vibeSignals.map((p, i) => (
                <motion.div
                  key={p.name}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.06 }}
                  className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-7 hover:border-white/20 hover:bg-white/[0.045] transition-colors"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.09), rgba(255,255,255,0.02))',
                      border: `1px solid ${p.border}`,
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
                    }}
                  >
                    <p.Icon className="w-5 h-5" strokeWidth={1.5} style={{ color: p.color }} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-1">{p.name}</h3>
                    <p className="text-sm text-neutral-400 leading-relaxed">{p.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Before you ship */}
        <section className="py-24 px-6 border-t border-white/10">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-14"
            >
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Before you ship</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">Six things AI-built sites get wrong</h2>
              <p className="text-lg md:text-xl text-neutral-400 max-w-xl mx-auto leading-relaxed">
                Fast builds skip the parts search and AI tools rely on. These checks are worth running before launch and again after big changes.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  title: 'Decide if you need a CMS first',
                  body: 'AI can build a custom blog or any section you update often, but it only includes what you ask for. An established CMS handles sitemaps, redirects and drafts for you. Use one for content that changes.',
                },
                {
                  title: 'Keep important content in the initial HTML',
                  body: 'If your reviews, product copy or FAQs appear only after JavaScript runs, crawlers may see an empty page. Ask the AI to render that content in the initial HTML, then check View Page Source (not Inspect).',
                },
                {
                  title: 'Protect SEO elements from AI edits',
                  body: 'AI tools often change more than you asked. A canonical tag on a promo page can be rewritten to point at itself. Save your canonicals, redirects and their reasons in your project instructions, and tell the AI not to change them without asking.',
                },
                {
                  title: 'Give the AI the business details schema needs',
                  body: 'AI writes valid schema, but it guesses context: whether a solo practitioner is a Person or an Organization, which LocalBusiness subtype fits, and which profiles belong in sameAs. Decide those yourself, then check the output against the real page.',
                },
                {
                  title: 'Check your platform after every change',
                  body: 'Improvements for new projects do not always apply to existing ones. When a platform moves a project to a new setup, your pages change, including the HTML crawlers receive. Test everything before you republish.',
                },
                {
                  title: 'Make sure Googlebot can reach you',
                  body: 'Hosting, databases and bot protection can block crawlers. A free database plan may pause after inactivity, and bot rules can treat Googlebot like any other bot. Check robots.txt, your sitemap and the Page Indexing report in Search Console.',
                },
              ].map((card, i) => (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-2xl p-7 border border-white/10 bg-white/[0.03]"
                >
                  <h3 className="text-lg font-bold text-white mb-3">{card.title}</h3>
                  <p className="text-neutral-400 text-sm leading-relaxed">{card.body}</p>
                </motion.div>
              ))}
            </div>

            <p className="mt-10 text-center text-neutral-400 text-sm max-w-2xl mx-auto leading-relaxed">
              Also: put forms, uploads and inputs behind an established form service rather than a custom handler, turn on Dependabot alerts for your repo, and watch Search Console's Security Issues report. Hacked sites can end up with spam pages and warnings in search results.
            </p>
          </div>
        </section>

        <VibeWorkflowDiagram />

        {/* Product Screenshots */}
        <section className="py-24 px-6 border-t border-white/10">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-14"
            >
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Inside Rain OS</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">Watch your score move as you ship</h2>
              <p className="text-lg md:text-xl text-neutral-400 max-w-xl mx-auto leading-relaxed">
                Every scan adds a point to each pillar, so you can see what changed after each fix.
              </p>
            </motion.div>

            <TrackDemo showLaneOnly={false} />

          </div>
        </section>

        <VibeFAQ />

        {/* CTA */}
        <section className="py-28 px-6 border-t border-white/10">
          <div className="max-w-3xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="rounded-[28px] border border-white/10 bg-white/[0.03] p-10"
            >
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">Stop building in the dark.</h2>
              <p className="text-lg text-neutral-400 mb-8 max-w-lg mx-auto leading-relaxed">
                Paste your address and see what AI can read. Free, no signup.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  to="/ai-check"
                  style={{ color: '#000000' }}
                  className="group flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 text-sm font-bold text-black transition-colors hover:bg-neutral-200"
                >
                  Check my site free
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
