import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useInView } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight,
  MapPin, ShoppingBag, PenLine, Sparkles, Code2, HelpCircle,
} from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';
import SiteFooter from '@/components/marketing/SiteFooter';
import { FAQ } from '@/components/marketing/MarketingComponents';
import { ENGINE_ICONS } from '@/components/marketing/engineIcons';
import HeroPrompt from '@/components/marketing/HeroPrompt';
import RainBackground from '@/components/marketing/RainBackground';
import { PillarVisual, LANE_EXAMPLES, CitationPanel, CITING_LANES, ShareCard, SHARE_LANES, DescribeCard, DESCRIBE_LANES } from '@/components/marketing/ToolVisuals';
import TrackDemo from '@/components/marketing/TrackDemo';
import ExampleFrame from '@/components/marketing/ExampleFrame';
import { TrackExample } from '@/components/marketing/IllustratedExample';

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ── The tools: stacked, each with a dynamic picture ───────────────────── */

// The three ways to run an analysis, shown under Run an Analysis.
const ANALYSIS_WAYS = [
  { label: 'Check My Writing', href: '/analyze', note: 'Articles, blogs and landing pages' },
  { label: 'Check a Web Page', href: '/url-scanner', note: 'Your website, with plain-English fixes' },
  { label: 'GitHub Code Check', href: '/repo-analysis', note: 'Docs, READMEs and apps on GitHub' },
];

const TOOLS = [
  {
    key: 'analysis',
    eyebrow: 'Improve your AI readability',
    title: 'Get your Rain Score and pillar breakdown',
    body: 'One score, split into the pillars that matter for your kind of business, with the fixes for each gap.',
    ways: [],
    href: '/analyze',
    visual: 'pillar' as const,
  },
  {
    key: 'citing',
    eyebrow: 'Is AI Citing Me?',
    title: 'See which AI tools cite your pages',
    lead: 'Citations:',
    body: 'Whether AI links to your pages when customers ask. Which pages, and where you rank among the sources it uses.',
    ways: [],
    href: '/citation-monitor',
    visual: 'citation' as const,
  },
  {
    key: 'recommends',
    eyebrow: 'Who AI Recommends',
    title: 'See how often you are named, against competitors',
    lead: 'Share of voice:',
    body: 'How often each AI tool names your business compared with the competitors it names.',
    ways: [],
    href: '/share-of-voice',
    visual: 'share' as const,
  },
  {
    key: 'describes',
    eyebrow: 'How AI Describes Me',
    title: 'See how AI describes your business',
    lead: 'Sentiment:',
    body: 'The wording each AI uses for your business, and whether it reads as positive, neutral or negative, so you know what to change.',
    ways: [],
    href: '/brand-visibility',
    visual: 'describe' as const,
  },
];

// The vibe coder example: the same page before and after the changes.
const VIBE = LANE_EXAMPLES[0];

// A tool's name, large and bold, with each word rising in turn as it scrolls into view.
// Filled numbered circle that marks the order of the steps on the page.
function StepBadge({ n }: { n: number }) {
  return (
    <span aria-hidden className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-black">{n}</span>
  );
}

function ToolTitle({ text }: { text: string }) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  return (
    <h3 className="text-2xl md:text-3xl font-bold tracking-[-0.035em] leading-[1.02] text-white">
      {words.map((w, i) => (
        <motion.span
          key={`${w}-${i}`}
          className="inline-block mr-[0.25em]"
          initial={reduce ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.6, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          {w}
        </motion.span>
      ))}
    </h3>
  );
}

// The options under an analysis: each one lights up once, in turn, then the cycle stops.
function WaysList({ ways }: { ways: { label: string; href: string; note: string }[] }) {
  const ref = useRef<HTMLUListElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const [lit, setLit] = useState(-1);
  useEffect(() => {
    if (reduce || !inView) return;
    const timers = ways.map((_, i) => window.setTimeout(() => setLit(i), i * 1000));
    timers.push(window.setTimeout(() => setLit(-1), ways.length * 1000));
    return () => timers.forEach(clearTimeout);
  }, [inView, reduce, ways]);
  return (
    <ul ref={ref} className="mt-3 space-y-2">
      {ways.map((w, i) => (
        <li key={w.label}>
          <Link
            to={w.href}
            className={`group flex items-baseline justify-between gap-4 rounded-lg border px-4 py-3 transition-colors duration-500 ${lit === i ? 'border-white/40 bg-white/[0.06]' : 'border-white/[0.07] hover:bg-white/[0.02]'}`}
          >
            <span className="text-[14px] text-white font-medium">{w.label}</span>
            <span className="text-[13px] text-neutral-500 group-hover:text-neutral-300 transition-colors">{w.note}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TrackRow() {
  return (
    <div className="pt-14 md:pt-20 pb-14 md:pb-20">
      <div className="max-w-3xl">
        <div className="flex items-start gap-3">
          <StepBadge n={3} />
          <h2 className="text-2xl md:text-3xl font-bold tracking-[-0.035em] leading-[1.02] text-white">See your progress</h2>
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-neutral-400">Check again after each fix and watch your scores move.</p>
      </div>
      <div className="mt-12">
        <ExampleFrame tool="Dashboard" flush><TrackDemo showLaneOnly={false} still /></ExampleFrame>
      </div>
    </div>
  );
}

// The four core pillars. Each cell shows its name; hovering, tabbing in or tapping
// opens its meaning underneath. The lane pillars sit in their own boxes, so they
// read as extras for one kind of business.
const CORE_PILLARS = [
  { name: 'Structure', meaning: 'Can AI actually read your source? How well your page translates into answers AI can extract.' },
  { name: 'Digital Authority', meaning: 'Is your site a source AI will name? How much trust and credibility AI sees in your business.' },
  { name: 'Conversion Readiness', meaning: 'Does your site convert AI-referred visitors? Whether a visitor who arrives from AI can act on it.' },
  { name: 'Easy to Quote', meaning: 'Can AI retrieval systems find and synthesize your content? How cleanly AI can lift a fact from your page.' },
];
const LANE_PILLARS = [
  { name: 'Product Discoverability', lane: 'For online sellers', meaning: 'Whether AI can find and recommend your products when shoppers ask.' },
  { name: 'Local Presence', lane: 'For local businesses', meaning: 'Whether AI knows where you are, what you serve and who to send there.' },
];
function PillarCell({ name, meaning, tag, boxed }: { name: string; meaning: string; tag?: string; boxed?: boolean }) {
  // Tapping opens the meaning on touch screens; hovering or keyboard focus opens it on desktop.
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => setOpen(o => !o)}
      className={`group relative block w-full p-6 text-left outline-none focus-visible:bg-white/[0.04] hover:bg-white/[0.03] transition-colors duration-500 ${boxed ? 'border border-white/10' : ''}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          {tag && <div className="mb-2 text-[13px] text-neutral-500">{tag}</div>}
          <div className="text-[18px] font-medium text-white">{name}</div>
        </div>
        <span style={{ color: "#A8203E" }} className={`text-[20px] leading-none transition-transform duration-500 group-hover:rotate-45 group-focus-visible:rotate-45 ${open ? 'rotate-45' : ''}`}>+</span>
      </div>
      <div className={`grid transition-[grid-template-rows] duration-700 ease-out group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
          <p className="mt-4 text-[14px] leading-relaxed text-neutral-400">{meaning}</p>
        </div>
      </div>
    </button>
  );
}

function PillarBand() {
  return (
    <section className="relative z-10 py-20 md:py-24 border-t border-white/[0.06]">
      <div className="max-w-[1104px] mx-auto px-6">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.03em] text-white text-balance">What we measure</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-neutral-400 text-balance">Every page gets four scores. Online stores and local businesses get one more each.</p>
        <div className="mt-14 grid grid-cols-1 md:grid-cols-4 border-t border-b border-white/10">
          {CORE_PILLARS.map((c, i) => (
            <div key={c.name} className={`${i > 0 ? 'border-t border-white/10 md:border-t-0 md:border-l md:border-white/10' : ''}`}>
              <PillarCell name={c.name} meaning={c.meaning} />
            </div>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {LANE_PILLARS.map(l => (
            <PillarCell key={l.name} name={l.name} meaning={l.meaning} tag={l.lane} boxed />
          ))}
        </div>
      </div>
    </section>
  );
}

// What to change on a vibe coder's page. Shortened from the app's own fixes,
// shown as a finished result. The same example business runs through every sample on the page.
const CHANGES = [
  'Say in one sentence near the top what the reader gets and why it beats the alternatives.',
  'Name who made it and exactly what it is: the product, the company and who it is for.',
  'Back your main claims with a number or a named source.',
  'Add real proof: reviews, ratings or results with names.',
  'End with one clear next step, and say what happens when they take it.',
];

function AnalysisFlow() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-16 items-start pt-14 md:pt-20 pb-14 md:pb-20">
      <div>
        <div className="flex items-center gap-3"><StepBadge n={1} /><ToolTitle text="Run an analysis" /></div>
        <div className="mt-6"><WaysList ways={ANALYSIS_WAYS} /></div>
      </div>
      <ExampleFrame tool="What to change" flush>
        <ol className="divide-y divide-white/[0.07]">
          {CHANGES.map((c, i) => (
            <li key={c} className="flex gap-4 px-6 py-4">
              <span className="w-4 shrink-0 text-[15px] tabular-nums text-neutral-500">{i + 1}</span>
              <span className="text-[15px] leading-relaxed text-neutral-200">{c}</span>
            </li>
          ))}
        </ol>
      </ExampleFrame>
    </div>
  );
}

function ToolsSection() {
  return (
    <>
    <section id="product" className="relative z-10 py-20 md:py-24 border-t border-white/[0.06]">
      <div className="max-w-[1104px] mx-auto px-6">
        <Reveal>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.03em] text-white max-w-3xl text-balance">
            See what AI can read. Fix what it can’t.
          </h2>
        </Reveal>
        <AnalysisFlow />
        <div className="border-t border-white/10">
          {TOOLS.slice(0, 1).map((t, k) => (
            <React.Fragment key={t.key}>
            <Reveal delay={0.05 * k}>
              <div className={k === 0 ? 'grid grid-cols-1 gap-10 items-stretch py-14 md:py-20 border-b border-white/10' : 'grid grid-cols-1 lg:grid-cols-[0.7fr_1.3fr] gap-10 lg:gap-16 items-stretch py-14 md:py-20 border-b border-white/10'}>
                <div>
                  <div className={k === 0 ? 'flex items-center gap-3' : undefined}>
                    {k === 0 && <StepBadge n={2} />}
                    <ToolTitle text={t.eyebrow} />
                  </div>
                  {t.key !== 'analysis' && <p className="mt-6 text-xl md:text-2xl font-semibold tracking-[-0.02em] text-white">{t.title}</p>}
                  {t.key !== 'analysis' && <p className="mt-4 text-[15px] leading-relaxed text-neutral-400">{t.lead && <span className="font-medium text-white">{t.lead} </span>}{t.body}</p>}
                  {t.ways.length > 0 && (
                    <>
                    <WaysList ways={t.ways} />
                    </>
                  )}
                </div>
                <div className={k === 0 ? 'min-w-0 h-full' : 'min-w-0 h-full lg:border-l lg:border-white/10 lg:pl-12'}>
                  {t.visual === 'pillar' ? <PillarVisual result={VIBE.after} label="After the changes" before={VIBE.before.overall} /> : t.visual === 'citation' ? <CitationPanel data={CITING_LANES[0]} /> : t.visual === 'share' ? <ShareCard data={SHARE_LANES[0]} /> : t.visual === 'describe' ? <DescribeCard data={DESCRIBE_LANES[0]} /> : null}
                </div>
              </div>
            </Reveal>
            {k === 0 && (
              <Reveal delay={0.05}>
                <TrackRow />
              </Reveal>
            )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
    <section className="relative z-10 py-20 md:py-24 border-t border-white/[0.06]">
      <div className="max-w-[1104px] mx-auto px-6">
        <Reveal>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.03em] text-white max-w-3xl text-balance">Watch how AI answers change over time</h2>
          <p className="mt-6 text-neutral-400 text-lg leading-relaxed max-w-2xl">Ask the same questions every week and see whether AI starts naming you.</p>
          <p className="mt-4 text-[15px] leading-relaxed text-neutral-500 max-w-2xl">New pages often show &ldquo;not cited&rdquo; at first. Changes take weeks to show.</p>
        </Reveal>
        <TrackExample index={4} inline />
        <div className="mt-16 md:mt-20">
          {TOOLS.slice(1).map((t, i) => {
            const k = i + 1;
            return (
            <React.Fragment key={t.key}>
            <Reveal delay={0.05 * k}>
              <div className={k === 0 ? 'grid grid-cols-1 gap-10 items-stretch py-14 md:py-20 border-b border-white/10' : 'grid grid-cols-1 lg:grid-cols-[0.7fr_1.3fr] gap-10 lg:gap-16 items-stretch py-14 md:py-20 border-white/10 ' + (i < 2 ? 'border-b' : '')}>
                <div>
                  <div className={k === 0 ? 'flex items-center gap-3' : undefined}>
                    {k === 0 && <StepBadge n={2} />}
                    <ToolTitle text={t.eyebrow} />
                  </div>
                  {t.key !== 'analysis' && <p className="mt-6 text-xl md:text-2xl font-semibold tracking-[-0.02em] text-white">{t.title}</p>}
                  {t.key !== 'analysis' && <p className="mt-4 text-[15px] leading-relaxed text-neutral-400">{t.lead && <span className="font-medium text-white">{t.lead} </span>}{t.body}</p>}
                  {t.ways.length > 0 && (
                    <>
                    <WaysList ways={t.ways} />
                    </>
                  )}
                </div>
                <div className={k === 0 ? 'min-w-0 h-full' : 'min-w-0 h-full lg:border-l lg:border-white/10 lg:pl-12'}>
                  {t.visual === 'pillar' ? <PillarVisual result={VIBE.after} label="After the changes" before={VIBE.before.overall} /> : t.visual === 'citation' ? <CitationPanel data={CITING_LANES[0]} /> : t.visual === 'share' ? <ShareCard data={SHARE_LANES[0]} /> : t.visual === 'describe' ? <DescribeCard data={DESCRIBE_LANES[0]} /> : null}
                </div>
              </div>
            </Reveal>
            </React.Fragment>
            );
          })}
        </div>
      </div>
    </section>
    </>
  );
}

/* ── Who it's for ─────────────────────────────────────────── */

const WHO = [
  { Icon: Sparkles, title: 'I build apps with AI tools', body: 'Bolt, Lovable, Replit, v0 or Cursor. Make sure AI can actually find what you built.', to: '/vibe-coders' },
  { Icon: MapPin, title: 'I run a local business', body: 'Plumbers, salons, dentists, restaurants. Help AI recommend you when people ask who\'s best nearby.', to: '/local-business' },
  { Icon: ShoppingBag, title: 'I sell products online', body: 'Shopify, Etsy, Amazon or your own store. Help AI suggest your products when people ask what to buy.', to: '/product-sellers' },
  { Icon: PenLine, title: 'I write or market content', body: 'Blogs, newsletters and landing pages. Write things AI names and links to.', to: '/content-writers' },
  { Icon: Code2, title: 'I write code and docs', body: 'READMEs, documentation and API references. Help AI explain your project correctly.', to: '/developers' },
];


function WhoSection({ onStart }: { onStart: () => void }) {
  return (
    <section id="who" className="relative z-10 py-20 md:py-24 border-t border-white/[0.06] scroll-mt-16">
      <div className="max-w-[1104px] mx-auto px-6">
        <Reveal className="text-center">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.03em] text-white text-balance">
            What are you working on?
          </h2>
          <p className="mt-4 text-neutral-400 text-lg max-w-xl mx-auto leading-relaxed">
            Pick the one that sounds most like you. We'll show you what matters for your kind of business.
          </p>
        </Reveal>
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {WHO.map((w, k) => (
            <Reveal key={w.title} delay={0.04 * k}>
              <Link
                to={w.to}
                className="group flex h-full flex-col rounded-xl border border-white/10 bg-[#0a0a0a] p-6 hover:border-[#ffffff]/50 hover:bg-[#ffffff]/[0.04] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffffff]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03]">
                    <w.Icon className="w-4 h-4 text-[#bdbdbd]" />
                  </span>
                  <ArrowRight className="w-4 h-4 text-neutral-600 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
                <div className="mt-5 text-[17px] font-medium text-white">{w.title}</div>
                <p className="mt-1.5 text-[14px] text-neutral-400 leading-relaxed">{w.body}</p>
              </Link>
            </Reveal>
          ))}
          <Reveal delay={0.2}>
            <button
              onClick={onStart}
              className="group flex h-full w-full flex-col rounded-xl border border-white/10 p-6 text-left hover:border-white/30 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffffff]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10">
                <HelpCircle className="w-4 h-4 text-neutral-400" />
              </span>
              <div className="mt-5 text-[17px] font-medium text-white">Not sure?</div>
              <p className="mt-1.5 text-[14px] text-neutral-400 leading-relaxed">Start free and choose inside the app. You can switch any time.</p>
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */

// A quiet row under the headline: the AI tools people ask. It names them, and
// makes no claim about which ones we check.
const AI_TOOLS = ['ChatGPT', 'Google AI Overviews', 'Google AI Mode', 'Gemini', 'Perplexity', 'Claude'];

function EngineMark({ name }: { name: string }) {
  const key = name.toLowerCase().split(" ")[0];
  if (key === 'chatgpt') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[1em] w-[1em] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.6}>
        {[0, 1, 2, 3, 4, 5].map(k => (
          <ellipse key={k} cx={12} cy={12} rx={4.2} ry={9} transform={`rotate(${k * 30} 12 12)`} />
        ))}
      </svg>
    );
  }
  const icon = key ? ENGINE_ICONS[key] : undefined;
  if (!icon) return null;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[1em] w-[1em] shrink-0">
      <path d={icon.path} fill="currentColor" />
    </svg>
  );
}

function AiToolRow() {
  return (
    <ul aria-label="AI tools people ask" className="mx-auto mt-12 flex max-w-[320px] flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[14px] font-medium text-neutral-500 sm:max-w-[500px] sm:gap-x-9 lg:max-w-none lg:gap-x-7 sm:text-[15px]">
      {AI_TOOLS.map(n => (
        <li key={n} className="inline-flex items-center gap-2 whitespace-nowrap"><EngineMark name={n} />{n}</li>
      ))}
    </ul>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const start = () => navigate('/login');
  return (
    <div className="relative min-h-screen bg-black text-white antialiased">
      <RainBackground />
      <MarketingNav onGetStartedClick={start} onLoginClick={() => navigate('/login?mode=login')} />

      <main className="relative">
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[960px] z-[1]"
            style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.035) 0%, rgba(255,255,255,0.012) 35%, transparent 65%)' }}
          />
          <div className="relative z-10 max-w-[1288px] mx-auto px-6 pt-28 md:pt-24 pb-16 flex flex-col items-center gap-16">
            <motion.div className="w-full text-center max-w-4xl mx-auto" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <h1 className="mt-7 text-[clamp(34px,10.6vw,64px)] leading-[1.05] font-semibold tracking-[-0.05em] text-balance">
                Be readable by AI.
              </h1>
              <p className="mx-auto mt-6 max-w-[560px] px-2 text-lg md:text-xl text-neutral-400 leading-relaxed text-balance">
                People now ask AI for answers. Rain OS shows you what AI can read on your site, and what to fix.
              </p>
              <div className="mt-10 flex flex-col items-center gap-4">
                <Link to="/ai-check" style={{ color: '#000000' }} className="h-11 px-6 rounded-md bg-white text-black text-[15px] font-medium hover:bg-neutral-200 transition-colors inline-flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  Check my site free <ArrowRight className="w-4 h-4" />
                </Link>
                <p className="text-sm text-neutral-400">No signup. Takes a few seconds.</p>
              </div>
              <AiToolRow />
            </motion.div>

            <motion.div
              className="min-w-0 w-full max-w-[1235px]"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <HeroPrompt />
            </motion.div>
          </div>
        </section>

        <section className="relative z-10 py-20 md:py-28">
          <div className="max-w-[1104px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 items-center">
            <Reveal>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.03em] text-white text-balance">
                <span style={{ color: '#A8203E' }}>Search is becoming an answer.</span> Make sure yours is the site AI can read.
              </h2>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-neutral-400">
                When someone asks AI a question, it reads a handful of websites and names the ones it can use. Rain OS scores how easy your site is for AI to read, and shows you what to change.
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="rounded-xl border border-white/10 bg-[#0a0a0a] p-8">
                <div className="text-7xl md:text-8xl font-semibold tracking-[-0.05em] tabular-nums" style={{ color: '#A8203E' }}>47%</div>
                <p className="mt-3 text-[15px] text-neutral-300 leading-relaxed">Fewer people click through to websites when Google AI Overviews shows an answer.</p>
                <a href="https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[13px] text-neutral-500 hover:text-neutral-300">
                  Pew Research Center, July 2025 <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        <WhoSection onStart={start} />
        <PillarBand />
        <ToolsSection />

        <div className="relative z-10 border-t border-white/[0.06]">
          <FAQ short />
        </div>

        <section className="relative z-10 overflow-hidden border-t border-white/[0.06]">
          <div className="relative max-w-4xl mx-auto px-6 py-32 text-center">
            <h2 className="text-4xl md:text-7xl font-semibold tracking-[-0.045em] text-balance">Get ready for AI.</h2>
            <p className="mt-6 text-lg text-neutral-400 max-w-xl mx-auto">Your first five analyses are free. No card needed.</p>
            <button onClick={start} className="mt-10 h-12 px-7 rounded-md bg-white text-black text-[15px] font-medium hover:bg-neutral-200 transition-colors inline-flex items-center gap-2">
              Start free <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
