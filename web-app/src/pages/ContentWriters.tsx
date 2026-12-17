import { LaneProgressSection, LaneTrackingSection } from '../components/marketing/LaneSections';
import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight, CheckCircle, FileText, Search, Zap,
  TrendingUp, Globe, Bot, BarChart3, BrainCircuit,
  ShieldCheck, MousePointerClick, SearchCheck, Layers, Radar
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getApiKey } from '@/api/client.js';
import { HybridFuture, ComparisonTable, FAQ } from '@/components/marketing/MarketingComponents';
import MarketingNav from '@/components/marketing/MarketingNav';
import TypewriterPlaceholder from '@/components/TypewriterPlaceholder';

import SiteFooter from '@/components/marketing/SiteFooter';

const MONO = "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace";
// The dot field from the Venn overlap, inverted for a dark card: fine white dots
// that fade out from the top-right corner. Used only on the Rain OS approach card.
const DOT_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(225deg, rgba(10,10,10,0) 0%, rgba(10,10,10,0.95) 60%), radial-gradient(circle, rgba(255,255,255,0.5) 1.1px, transparent 1.5px)',
  backgroundSize: 'auto, 7px 7px',
};

const pillars = [
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.25)',
    Icon: BrainCircuit,
    name: 'Structure',
    desc: 'How easily AI assistants can pull a clear answer out of your content.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.25)',
    Icon: ShieldCheck,
    name: 'Digital Authority',
    desc: 'The trust signals that make AI tools choose your content over a competitor\'s.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.25)',
    Icon: MousePointerClick,
    name: 'Conversion Readiness',
    desc: 'How effectively your content turns AI-referred readers into customers.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.25)',
    Icon: Layers,
    name: 'Easy to Quote',
    desc: 'How easily AI can pull a single clear answer out of your content and use it.',
  },
];

const features = [
  {
    Icon: BarChart3,
    title: 'Actionable Breakdown',
    desc: 'Every analysis returns specific, ordered recommendations — not vague suggestions. Know what to fix and why.',
  },
  {
    Icon: Bot,
    title: 'New Information',
    desc: 'AI already knows what is common. We score how much new, specific information your content adds.',
  },
  {
    Icon: Search,
    title: 'Matches Real Questions',
    desc: 'We compare your content with the questions people ask AI about your topic, and show where it does not answer them.',
  },
  {
    Icon: Radar,
    title: 'Is AI Citing Me?',
    desc: 'See whether ChatGPT, Google AI Overviews, Perplexity and Claude cite your pages or mention your business for the topics you care about, and track it every week.',
  },
  {
    Icon: TrendingUp,
    title: 'Score History',
    desc: 'Track every revision. See exactly which changes moved the needle so you can replicate what works.',
  },
  {
    Icon: Zap,
    title: 'Built-in Rewrite Tools',
    desc: 'Suggest AI-ready titles, generate meta descriptions, rewrite vague sentences — without leaving the dashboard.',
  },
];

const steps = [
  { num: '01', title: 'Paste your content', desc: 'Drop any blog post, article, or landing page copy into the analyzer.' },
  { num: '02', title: 'Get your Rain Score', desc: 'Receive one weighted score across the pillars for your lane, with a full signal breakdown.' },
  { num: '03', title: 'Fix and re-score', desc: 'Apply the recommendations, re-run the analysis, and watch your score climb.' },
];


// Questions a writer or marketer is likely to ask on this page.
const WRITER_FAQS = [
  { q: "How do mentions and citations relate to AI readability?", a: "Readability is what you improve: Rain OS scores it at each analysis and shows what to fix. Mentions and citations are what AI does with your pages, which you can track over time. They are separate, and neither is guaranteed." },
  { q: "How do I get my articles cited or mentioned by AI?", a: "Answer the question near the top, state specific facts such as numbers, names and dates, and keep each section to one idea. Rain OS scores these qualities on your draft and shows you what to change. It makes your content easier for AI to use, but it cannot guarantee a citation or mention." },
  { q: "What's the difference between a mention and a citation?", a: "A mention is when an AI names your business in an answer without linking to one of your pages. A citation is when it links to a page on your site as a source. The two go together: a mention often comes first, and Rain OS tracks both. Each check is a snapshot of one answer at that time." },
  { q: "Does Rain OS rewrite my writing?", a: "It suggests better titles, page descriptions, short summaries and clearer wording for vague sentences. You review each change before you use it, so the writing stays yours." },
  { q: "How is my writing scored?", a: "Every analysis scores four core pillars: Structure, Digital Authority, Conversion Readiness and Easy to Quote. The Rain Score combines them with equal weight. Deeper checks, such as how much new information a piece adds and how well it matches the questions people ask, feed into those pillars." },
  { q: "Can I track whether AI cites or mentions my articles?", a: "Yes. On Pro and Business, Is AI Citing Me? can re-check the questions you choose each week and record whether each AI cited or mentioned you. Each check is a snapshot, so the results can change from one week to the next." },
  { q: "Do you guarantee that AI will cite or mention my article?", a: "No. AI answers change with the question, the day and the sources available. Rain OS shows what to improve and checks what AI says, but it cannot promise a citation or a mention." },
];

export default function ContentWriters() {
  const navigate = useNavigate();
  const [content, setContent] = useState('');
  const [heroFocused, setHeroFocused] = useState(false);
  const heroInputRef = useRef<HTMLTextAreaElement>(null);

  // Sign-in keeps the text and hands it to the analyzer once the account is ready.
  const startAnalysis = () => {
    if (!content.trim()) return;
    // Signed-in visitors go straight to the analysis; everyone else signs in first.
    if (getApiKey()) {
      navigate('/analyze', { state: { pendingContent: content.trim() } });
      return;
    }
    navigate('/login', { state: { pendingContent: content.trim() } });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startAnalysis();
  };

  // Enter submits; Shift+Enter still adds a new line.
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      startAnalysis();
    }
  };

  return (
    <div className="flex flex-col min-h-screen relative z-10 selection:bg-white/[0.08]">
      <MarketingNav onLoginClick={() => navigate('/login?mode=login')} onGetStartedClick={() => navigate('/login')} />

      <main className="flex-grow">
        {/* Hero */}
        <section className="pt-40 pb-24 md:pt-52 md:pb-40 relative z-10 px-6 overflow-hidden" style={{ paddingTop: '10rem', paddingBottom: '6rem' }}>
          {/* The Venn dot field, densest along the top edge and gone before the headline. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.22) 1.1px, transparent 1.5px)',
              backgroundSize: '7px 7px',
              maskImage: 'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.5) 18%, transparent 42%)',
              WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.5) 18%, transparent 42%)',
            }}
          />
          <div className="relative max-w-5xl mx-auto flex flex-col gap-12 items-center">
            <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="text-center">
              {/* The column is as wide as the one-line headline; the paragraph takes that width. */}
              <div className="mx-auto w-fit max-w-full space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500 mb-5">For writers and marketers</p>
              <h1 className="text-4xl md:text-5xl font-semibold leading-[1.05] text-white"
                style={{ letterSpacing: '-0.04em', fontFeatureSettings: '"cv11" on, "ss01" on, "calt" on' }}>
                Write content that{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white/40 to-white/20">
                  AI tools can see
                </span>
              </h1>

              <p className="w-0 min-w-full text-neutral-400 text-base md:text-lg font-normal leading-relaxed">
                Rain OS shows you what to change so your writing is easier for AI to find and use, then checks whether AI is citing or mentioning you for the questions that matter.
              </p>
              </div>
            </motion.div>

            {/* Content Box with Typewriter */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative w-full max-w-3xl"
            >
              <div className="absolute -inset-[1px] rounded-[25px] pointer-events-none"
                style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04), rgba(255,255,255,0.06))', filter: 'blur(0px)' }} />
              <form onSubmit={handleSubmit} className="rounded-[24px] p-2 text-left relative group" style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 60px -12px rgba(0,0,0,0.7)' }}>
                <div className="relative">
                  <TypewriterPlaceholder
                    value={content}
                    isFocused={heroFocused}
                    padding="24px"
                    fontSize="18px"
                    lineHeight="1.625"
                    color="rgba(255,255,255,0.28)"
                  />
                  <textarea
                    ref={heroInputRef}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onFocus={() => setHeroFocused(true)}
                    onBlur={() => setHeroFocused(false)}
                    onKeyDown={handleKeyDown}
                    className="w-full h-40 bg-transparent border-0 resize-none p-6 text-neutral-200 focus:ring-0 focus:outline-none text-lg leading-relaxed font-sans relative z-10"
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-4 px-6 pb-4 relative z-10">
                  <div className="flex items-center gap-4">
                    <button
                      type="submit"
                      className="text-black rounded-xl px-6 py-2.5 text-sm font-bold transition-all flex items-center gap-2 group/btn"
                      style={{ background: 'var(--cyan)', boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
                    >
                      Analyze now
                      <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        </section>

        {/* Problem Section */}
        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-14"
            >
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">
                SEO alone won't get you cited or mentioned
              </h2>
              <p className="text-neutral-400 max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
                AI tools choose sources by structure, authority and clarity, not keyword density. Content that ranks well on Google can still fail these checks.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { n: '01', label: 'The old approach', body: 'Optimize for keyword rankings. Wait for traffic. Hope it converts.', dim: true },
                { n: '02', label: 'What\'s changed', body: 'AI answers questions directly. It cites a few sources, and pages it cannot read are easy to pass over.' },
                { n: '03', label: 'The Rain OS approach', grid: true, body: 'Score your content against the signals AI uses. Fix what matters, so your pages are easier for AI to use.', featured: true },
              ].map((c, i) => (
                <motion.div
                  key={c.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  style={c.grid ? DOT_STYLE : undefined}
                  className={`relative flex min-h-[260px] flex-col rounded-2xl border p-8 md:p-10 ${
                    c.featured
                      ? 'border-white/30 bg-gradient-to-b from-white/[0.09] to-white/[0.02] shadow-[0_30px_80px_-30px_rgba(255,255,255,0.25)]'
                      : c.dim
                      ? 'border-white/[0.06] bg-white/[0.015]'
                      : 'border-white/15 bg-white/[0.04]'
                  }`}
                >
                  <span className="text-[12px] tracking-[0.12em] text-neutral-500" style={{ fontFamily: MONO }}>{c.n}</span>
                  <p className={`mt-6 text-xl md:text-2xl font-semibold leading-snug ${c.dim ? 'text-neutral-500' : 'text-white'}`}>
                    {c.label}
                  </p>
                  <p className={`mt-4 text-base leading-relaxed ${c.dim ? 'text-neutral-600' : c.featured ? 'text-neutral-200' : 'text-neutral-400'}`}>{c.body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* People and machines */}
        <HybridFuture />

        {/* Four Pillars */}
        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-12"
            >
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">How we score</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">Four core pillars. One Rain Score.</h2>
              <p className="text-neutral-400 max-w-xl leading-relaxed">
                Every analysis returns one Rain Score: the four pillars, each scored and weighted equally.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {pillars.map((p, i) => (
                <motion.div
                  key={p.name}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.08 }}
                  className="flex items-start gap-6 rounded-2xl border border-white/10 bg-white/[0.02] p-8 md:p-10 hover:border-white/20 transition-colors"
                >
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ background: p.bg, border: `1px solid ${p.border}` }}>
                    <p.Icon className="w-6 h-6" style={{ color: p.color }} />
                  </div>
                  <div>
                    <h3 className="text-xl md:text-2xl font-semibold text-white mb-2">{p.name}</h3>
                    <p className="text-base text-neutral-400 leading-relaxed">{p.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-14"
            >
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Simple workflow</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white">Three steps to check and improve a draft</h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
              {steps.map((s, i) => (
                <motion.div
                  key={s.num}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="text-center"
                >
                  <span className="text-5xl md:text-6xl font-bold text-white/[0.08] block mb-6">{s.num}</span>
                  <h3 className="text-xl md:text-2xl font-semibold text-white mb-3">{s.title}</h3>
                  <p className="text-base md:text-lg text-neutral-400 leading-relaxed">{s.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-12"
            >
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Everything included</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white">Built for writers and marketers</h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.07 }}
                  whileHover={{ y: -4 }}
                  className="group relative flex min-h-[260px] flex-col rounded-2xl border border-white/10 bg-white/[0.02] p-8 transition-colors hover:border-white/25 hover:bg-white/[0.04] md:p-10"
                >
                  <div className="relative flex items-center justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-b from-white/[0.10] to-white/[0.02] text-white transition-transform duration-300 group-hover:scale-105">
                      <f.Icon className="h-6 w-6" strokeWidth={1.5} />
                    </div>
                    <span className="text-[12px] tracking-[0.12em] text-neutral-500" style={{ fontFamily: MONO }}>{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <h3 className="mt-8 text-xl font-semibold text-white md:text-2xl">{f.title}</h3>
                  <p className="mt-3 text-base leading-relaxed text-neutral-400">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <ComparisonTable />
        <LaneProgressSection />
        <LaneTrackingSection tool="citation" laneName="Writers & marketers" />
        <FAQ items={WRITER_FAQS} title="Questions writers and marketers ask" />

        {/* CTA */}
        <section className="py-28 px-6 border-t border-white/[0.06] relative overflow-hidden">
          {/* The Venn dot field, faded in an oval behind the closing message. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.18) 1.1px, transparent 1.5px)',
              backgroundSize: '7px 7px',
              maskImage: 'radial-gradient(ellipse 55% 65% at 50% 50%, #000 0%, transparent 75%)',
              WebkitMaskImage: 'radial-gradient(ellipse 55% 65% at 50% 50%, #000 0%, transparent 75%)',
            }}
          />
          <div className="relative max-w-2xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">
                See how AI reads your writing
              </h2>
              <p className="text-neutral-400 text-lg mb-8 leading-relaxed">
                Paste your content for a full AI readability score.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={() => navigate('/login')}
                  className="flex items-center gap-2 text-black rounded-xl px-8 py-4 text-sm font-bold transition-all hover:scale-105 active:scale-95 group"
                  style={{ background: 'var(--cyan)' }}
                >
                  Score your draft free
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}
