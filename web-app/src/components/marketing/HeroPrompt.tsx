import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion, useInView } from 'framer-motion';
import { Sparkles, X, ArrowRight, ArrowUp } from 'lucide-react';

// The hero: someone asks an AI a question, the answer lists a few businesses,
// then the card tilts and either your result pops out ("cited") or a note
// says you're missing. Example data: one scene per lane, each on a different engine.

// The soft blue line along the top edge of the question box. It is a single gentle
// curve, faded at both ends, that rises and falls slightly.
const FLUTTER_PATH = 'M0 20 Q 300 12 600 20 T 1200 20';

const MONO: React.CSSProperties = { fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace" };

type Item = { name: string; why: string; source: string; you?: boolean };
type Scene = { engine: string; dot: string; prompt: string; intro: string; items: Item[]; found: boolean };

// One scene per lane, so every kind of visitor sees their own question.
const SCENES: Scene[] = [
  {
    // Local service business
    engine: 'ChatGPT', dot: '#10a37f',
    prompt: "Who's the best emergency plumber near Phoenix that's open right now?",
    intro: 'Here are well-reviewed plumbers in Phoenix with 24/7 service:',
    items: [
      { name: 'Saguaro Lane Plumbing', why: '24/7 dispatch, 4.9★ from 800+ reviews', source: 'phoenixlocalguide.com' },
      { name: 'Brightside Plumbing', why: 'Fast response and upfront pricing, licensed in Arizona', source: 'brightsideplumbing.com', you: true },
      { name: 'Copper Basin Plumbing', why: 'Same-day repairs across Maricopa County', source: 'homeservicepro.com' },
    ],
    found: true,
  },
  {
    // Online sellers
    engine: 'Google AI Overview', dot: '#7e7e7e',
    prompt: 'best eco-friendly yoga mat under $100',
    intro: 'Popular eco-friendly yoga mats under $100 include:',
    items: [
      { name: 'Jade Harmony Mat', why: 'Natural tree rubber, made in the USA', source: 'outdoorsupply.com' },
      { name: 'Ekofirm Mat', why: 'Biodegradable, strong grip', source: 'gearlabreview.com' },
      { name: 'Trailmat Travel Mat', why: 'Eco-polyurethane, alignment markers', source: 'forumtalk.net' },
    ],
    found: false,
  },
  {
    // Writers and marketers
    engine: 'Perplexity', dot: '#8d8d8d',
    prompt: 'How should a freelance designer price their first projects?',
    intro: 'Most guides suggest starting from a day rate, then moving to project pricing:',
    items: [
      { name: 'Pricing your design work: a beginner’s guide', why: 'Day-rate formula with worked examples', source: 'designdesk.com', you: true },
      { name: 'How much to charge as a freelancer', why: 'Survey of 2,000 freelancers', source: 'marketingcraft.com' },
      { name: 'Value-based pricing explained', why: 'When to stop charging by the hour', source: 'blogplatform.net' },
    ],
    found: true,
  },
  {
    // Vibe coders
    engine: 'Claude', dot: '#d97757',
    prompt: "What's a good app for tracking habits with friends?",
    intro: 'A few social habit trackers people recommend:',
    items: [
      { name: 'Habitquest', why: 'Turns habits into a game with parties', source: 'habitquest.app' },
      { name: 'Streakly', why: 'Simple and private, iPhone only', source: 'appreviewweekly.com' },
      { name: 'Daily Tally', why: 'Detailed trends and journaling', source: 'forumtalk.net' },
    ],
    found: false,
  },
  {
    // Developers
    engine: 'Google AI Mode', dot: '#737373',
    prompt: 'How do I add rate limiting to an Express API?',
    intro: 'The usual approach is middleware. Common options:',
    items: [
      { name: 'rate-limit-kit', why: 'Drop-in middleware, memory or Redis store', source: 'packagerepo.dev' },
      { name: 'Lumen rate limiter docs', why: 'Sliding-window limits with one config line', source: 'docs.lumenlib.dev', you: true },
      { name: 'Rate limiting guide', why: 'Token bucket vs fixed window', source: 'codeanswers.dev' },
    ],
    found: true,
  },
];

type Phase = 'typing' | 'thinking' | 'answer' | 'reveal';

export default function HeroPrompt() {
  const reduce = useReducedMotion();
  // The example stays still until it scrolls into view, then runs once.
  const ref = useRef<HTMLDivElement | null>(null);
  // Runs only while the whole card is on screen; it pauses when it leaves and resumes when it returns.
  const started = useInView(ref, { amount: 1 });
  const [i, setI] = useState(0);
  // Opens on a finished answer, so the first thing a visitor sees is never an empty box.
  const [phase, setPhase] = useState<Phase>('reveal');
  const [typed, setTyped] = useState(SCENES[0].prompt.length);
  const [shown, setShown] = useState(3);
  const s = SCENES[i];

  useEffect(() => {
    if (reduce || !started) return;
    let t: ReturnType<typeof setTimeout>;
    if (phase === 'typing') {
      if (typed < s.prompt.length) t = setTimeout(() => setTyped(n => n + 1), 32);
      else t = setTimeout(() => setPhase('thinking'), 350);
    } else if (phase === 'thinking') {
      t = setTimeout(() => setPhase('answer'), 1000);
    } else if (phase === 'answer') {
      if (shown < s.items.length) t = setTimeout(() => setShown(n => n + 1), 380);
      else t = setTimeout(() => setPhase('reveal'), 500);
    } else {
      t = setTimeout(() => {
        setI(n => (n + 1) % SCENES.length);
        setTyped(0); setShown(0); setPhase('typing');
      }, 3600);
    }
    return () => clearTimeout(t);
  }, [phase, typed, shown, s, reduce, started]);

  const revealed = phase === 'reveal';

  return (
    <div ref={ref} className="relative mx-auto w-full" style={{ perspective: 1400 }}>
      <div className="pointer-events-none absolute -inset-10 rounded-[40px] blur-3xl opacity-60"
        style={{ background: 'radial-gradient(50% 50% at 50% 40%, rgba(255,255,255,0.22), transparent 70%)' }} />
      <motion.div
        className="relative rounded-2xl border border-white/10 bg-[#0b0b0c]/95 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] text-left"
        style={{ transformStyle: 'preserve-3d' }}
        animate={{ rotateX: 0, rotateY: 0, y: 0 }}
        transition={{ type: 'spring', stiffness: 70, damping: 16 }}
      >
        {/* Top bar: which AI is answering */}
        <div className="flex items-center justify-between px-5 h-12 border-b border-white/[0.07]">
          <AnimatePresence mode="wait">
            <motion.div key={s.engine} className="flex items-center gap-2 text-[13px] text-neutral-200"
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
              <span className="w-2 h-2 rounded-full" style={{ background: s.dot }} />
              {s.engine}
            </motion.div>
          </AnimatePresence>
          <span className="text-[10px] text-neutral-600" style={MONO}>EXAMPLE</span>
        </div>

        <div className="px-5 sm:px-7 py-6 min-h-[440px] flex flex-col" style={{ transformStyle: 'preserve-3d' }}>
          {/* The question: sent from the box at the bottom, it rises to the top */}
          <div className="min-h-[44px]">
            {phase !== 'typing' && (
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 150 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="flex justify-end"
              >
                <div className="max-w-[85%] rounded-2xl rounded-br-md bg-white/[0.07] px-4 py-2.5 text-[15px] text-white">
                  {s.prompt}
                </div>
              </motion.div>
            )}
          </div>

          {/* The answer */}
          <div className="mt-6 flex gap-3" style={{ transformStyle: 'preserve-3d' }}>
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06]">
              <Sparkles className="w-3.5 h-3.5 text-neutral-300" />
            </div>
            <div className="flex-1 min-w-0" style={{ transformStyle: 'preserve-3d' }}>
              {phase === 'thinking' && (
                <div className="flex gap-1.5 pt-2.5" aria-label="Thinking">
                  {[0, 1, 2].map(d => (
                    <motion.span key={d} className="w-1.5 h-1.5 rounded-full bg-neutral-500"
                      animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: d * 0.15 }} />
                  ))}
                </div>
              )}
              {phase === 'typing' && (
                <div className="space-y-2.5 pt-2" aria-hidden="true">
                  {['w-[72%]', 'w-[56%]', 'w-[38%]'].map((w, d) => (
                    <motion.div key={d} className={`h-2.5 rounded-full bg-white/[0.06] ${w}`}
                      animate={{ opacity: [0.35, 0.8, 0.35] }} transition={{ duration: 2, repeat: Infinity, delay: d * 0.2 }} />
                  ))}
                </div>
              )}
              {(phase === 'answer' || revealed) && (
                <>
                  <p className="text-[14px] text-neutral-300">{s.intro}</p>
                  <ol className="mt-3 space-y-2" style={{ transformStyle: 'preserve-3d' }}>
                    {s.items.slice(0, shown).map((it, k) => {
                      const pop = false; // no business is singled out as the winner
                      return (
                        <motion.li
                          key={`${i}-${it.name}`}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{
                            opacity: 1,
                            y: 0,
                            z: pop && !reduce ? 70 : 0,
                            scale: pop ? 1.04 : 1,
                          }}
                          transition={{ type: 'spring', stiffness: 120, damping: 15 }}
                          className={`relative flex items-start gap-3 rounded-xl border px-3.5 py-3 ${pop ? 'border-[#ffffff] bg-[#0f1a26]' : 'border-white/[0.07] bg-white/[0.02]'}`}
                          style={pop ? { boxShadow: '0 24px 60px -12px rgba(255,255,255,0.55)' } : undefined}
                        >
                          <span className="text-[12px] text-neutral-500 pt-0.5 w-4" style={MONO}>{k + 1}</span>
                          <div className="min-w-0 flex-1">
                            <div className="text-[14.5px] text-white font-medium">{it.name}</div>
                            <div className="text-[13px] text-neutral-400 truncate">{it.why}</div>
                          </div>
                          <span className="text-[11px] text-neutral-500 pt-1 hidden sm:inline" style={MONO}>{it.source}</span>
                        </motion.li>
                      );
                    })}
                  </ol>
                </>
              )}
            </div>
          </div>



          {/* The box the question is typed into */}
          <div className="relative mt-auto pt-6">
            {/* A soft blue glow along the top edge of the box, fluttering gently in and out */}
            <div className="pointer-events-none absolute inset-x-[4%] top-3 h-6 blur-[5px]" aria-hidden="true">
              <motion.svg
                viewBox="0 0 1200 40"
                preserveAspectRatio="none"
                className="h-full w-full overflow-visible"
                animate={reduce || !started ? undefined : { y: [0, -3, 0, 2, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <defs>
                  <linearGradient id="rainFlutterGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#2563EB" stopOpacity="0" />
                    <stop offset="0.5" stopColor="#2563EB" stopOpacity="0.9" />
                    <stop offset="1" stopColor="#2563EB" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={FLUTTER_PATH} fill="none" stroke="url(#rainFlutterGrad)" strokeWidth={3} strokeLinecap="round" />
              </motion.svg>
            </div>
            <div className="relative flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0b0b0c]/85 px-4 py-3">
              <div className="min-w-0 flex-1 text-[15px] text-white">
                {phase === 'typing' ? (
                  <>
                    {s.prompt.slice(0, typed)}
                    <span className="inline-block w-[2px] h-[1em] bg-[#ffffff] align-[-2px] ml-0.5 animate-pulse" />
                  </>
                ) : (
                  <span className="text-neutral-600">Ask anything</span>
                )}
              </div>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${phase === 'typing' && typed === s.prompt.length ? 'bg-white text-black' : 'bg-white/10 text-neutral-500'}`}>
                <ArrowUp className="w-4 h-4" />
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Which scene is showing */}
      <div className="mt-6 flex justify-center gap-1.5" aria-hidden="true">
        {SCENES.map((_, k) => (
          <span key={k} className={`h-1 rounded-full transition-all duration-500 ${k === i ? 'w-6 bg-[#ffffff]' : 'w-1.5 bg-white/20'}`} />
        ))}
      </div>
    </div>
  );
}
