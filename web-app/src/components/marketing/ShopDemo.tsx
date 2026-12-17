import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';

// A shopper asks an AI assistant for a product. First the seller's wallet is missing
// from the answer; Rain OS checks the product page and fills the gaps; asked again,
// the wallet is in the answer. Fictional brands, illustrative only.

type Product = { brand: string; name: string; price: string; rating: string; note: string; color: string; accent: string; you?: boolean };

const QUESTION = 'best waterproof travel wallet under $80';

const BEFORE: Product[] = [
  { brand: 'Carrysmith', name: 'Voyager RFID Wallet', price: '$69', rating: '4.7', note: 'Waterproof, 6 cards', color: '#1f3a5f', accent: '#3d6fa8' },
  { brand: 'Pathfold', name: 'Trek Zip Wallet', price: '$74', rating: '4.5', note: 'Water-resistant', color: '#3b3b3b', accent: '#7a7a7a' },
  { brand: 'Northline', name: 'Passport Sleeve', price: '$58', rating: '4.4', note: 'Splash-proof', color: '#5a3a22', accent: '#9a6a44' },
];

const YOURS: Product = { brand: 'Harbor Wallet Co.', name: 'Tide Waterproof Wallet', price: '$64', rating: '4.8', note: 'Waterproof · 3 colours · In stock', color: '#0f766e', accent: '#2dd4bf', you: true };
const AFTER: Product[] = [BEFORE[0], YOURS, BEFORE[1]];

const CHECKS = [
  { label: 'Price in page text', before: 'Only in an image' },
  { label: 'Every colour listed', before: '1 of 3 listed' },
  { label: 'Stock and delivery', before: 'Missing' },
  { label: 'Waterproof rating', before: 'Not stated' },
  { label: 'Product structured data', before: 'Missing' },
];

// Scenes and how long each lasts (ms).
const SCENES = [
  { id: 'type', ms: 2600 },
  { id: 'answer1', ms: 3800 },
  { id: 'scan', ms: 2200 },
  { id: 'fix', ms: 3400 },
  { id: 'type2', ms: 1600 },
  { id: 'answer2', ms: 5200 },
] as const;
type SceneId = typeof SCENES[number]['id'];

function Wallet({ color, accent, size = 64 }: { color: string; accent: string; size?: number }) {
  const id = `w${color.slice(1)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={accent} />
          <stop offset="1" stopColor={color} />
        </linearGradient>
      </defs>
      <rect x="6" y="14" width="52" height="38" rx="7" fill={`url(#${id}g)`} />
      <rect x="9" y="17" width="46" height="32" rx="5" fill="none" stroke="rgba(255,255,255,0.35)" strokeDasharray="2 2" />
      <path d="M6 24 h52" stroke="rgba(0,0,0,0.25)" strokeWidth="1.5" />
      <rect x="40" y="28" width="18" height="12" rx="4" fill={color} stroke="rgba(255,255,255,0.3)" />
      <circle cx="46" cy="34" r="2.2" fill="rgba(255,255,255,0.75)" />
      <rect x="14" y="10" width="20" height="8" rx="2" fill="#e8e2d6" transform="rotate(-6 24 14)" />
    </svg>
  );
}

function ProductCard({ p, delay }: { p: Product; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={`flex items-center gap-3 rounded-xl border p-3 ${p.you ? 'border-teal-400/60 bg-teal-400/[0.08] shadow-[0_0_0_1px_rgba(45,212,191,0.25),0_10px_30px_-10px_rgba(45,212,191,0.45)]' : 'border-white/10 bg-white/[0.04]'}`}
    >
      <div className="shrink-0 rounded-lg bg-[#f3efe8] p-1"><Wallet color={p.color} accent={p.accent} size={52} /></div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[13px] font-semibold text-white">{p.name}</span>
          {p.you && <span className="shrink-0 rounded-full bg-teal-400 px-1.5 py-px text-[10px] font-bold text-black">You</span>}
        </div>
        <div className="text-[12px] text-neutral-400">{p.brand} · {p.note}</div>
        <div className="mt-1 flex items-center gap-2 text-[12px]">
          <span className="font-semibold text-white">{p.price}</span>
          <span className="text-amber-300">★ {p.rating}</span>
        </div>
      </div>
    </motion.div>
  );
}

function Typed({ text, ms }: { text: string; ms: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const step = Math.max(20, ms / text.length);
    const t = setInterval(() => setN(v => (v >= text.length ? v : v + 1)), step);
    return () => clearInterval(t);
  }, [text, ms]);
  return <>{text.slice(0, n)}<span className="ml-px inline-block h-4 w-[2px] translate-y-[3px] animate-pulse bg-white/70" /></>;
}

export default function ShopDemo() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [i, setI] = useState(0);
  const scene: SceneId = reduce ? 'answer2' : SCENES[i].id;

  useEffect(() => {
    if (reduce || !inView) return;
    const t = setTimeout(() => setI(v => (v + 1) % SCENES.length), SCENES[i].ms);
    return () => clearTimeout(t);
  }, [i, inView, reduce]);

  const asking = scene === 'type' || scene === 'type2';
  const second = scene === 'type2' || scene === 'answer2';
  const showRain = scene === 'scan' || scene === 'fix';
  const fixed = scene === 'fix' || second;

  return (
    <div ref={ref} className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      {/* Shopper's AI assistant */}
      <div className="rounded-2xl border border-white/10 bg-[#0b0b0b] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.7)] overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 text-xs text-neutral-500">AI shopping assistant</span>
          <span className="ml-auto text-[11px] text-neutral-600">{second ? 'Asked again, after fixes' : 'Shopper'}</span>
        </div>
        <div className="min-h-[380px] space-y-4 p-5">
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl rounded-br-md bg-white px-4 py-2.5 text-[14px] text-black">
              {asking ? <Typed key={scene} text={QUESTION} ms={SCENES[scene === 'type' ? 0 : 4].ms - 600} /> : QUESTION}
            </div>
          </div>
          <AnimatePresence mode="wait">
            {!asking && (
              <motion.div key={second ? 'a2' : 'a1'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                <p className="text-[14px] leading-relaxed text-neutral-300">
                  Here are three waterproof travel wallets under $80, based on price, reviews and stock:
                </p>
                <div className="space-y-2.5">
                  {(second ? AFTER : BEFORE).map((p, k) => <ProductCard key={p.brand + scene} p={p} delay={0.15 + k * 0.25} />)}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* What it means for the seller */}
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#0b0b0b] p-5">
          <div className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">Your product</div>
          <div className="mt-3 flex items-center gap-3">
            <div className="rounded-lg bg-[#f3efe8] p-1"><Wallet color={YOURS.color} accent={YOURS.accent} size={56} /></div>
            <div>
              <div className="text-[15px] font-semibold text-white">{YOURS.name}</div>
              <div className="text-[12px] text-neutral-400">{YOURS.brand} · $64</div>
            </div>
          </div>
          <div className="mt-4">
            {scene === 'answer1' && <Status tone="bad" text="Not in the answer. The assistant couldn't find your price, colours or stock." />}
            {scene === 'type' && <Status tone="idle" text="A shopper is asking about your kind of product." />}
            {showRain && <Status tone="work" text={scene === 'scan' ? 'Rain OS is checking your product page…' : 'Fixes applied to the product page.'} />}
            {second && <Status tone="good" text={scene === 'answer2' ? 'Now in the answer, with price, colours and stock shown.' : 'The shopper asks again…'} />}
          </div>
        </div>

        <div className={`rounded-2xl border p-5 transition-colors duration-500 ${showRain ? 'border-white/25 bg-white/[0.04]' : 'border-white/10 bg-[#0b0b0b]'}`}>
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">Rain OS product check</span>
            <span className="text-[13px] text-neutral-400">
              <span className={`text-2xl font-semibold ${fixed ? 'text-teal-300' : 'text-rose-300'}`}>{fixed ? 86 : 41}</span> /100
            </span>
          </div>
          <ul className="mt-4 space-y-2.5">
            {CHECKS.map((c, k) => {
              const done = fixed && (scene !== 'fix' || true);
              return (
                <li key={c.label} className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="text-neutral-300">{c.label}</span>
                  <motion.span
                    key={String(done)}
                    initial={{ opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: scene === 'fix' ? k * 0.35 : 0 }}
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${done ? 'bg-teal-400/15 text-teal-300' : 'bg-rose-400/15 text-rose-300'}`}
                  >
                    {done ? 'Fixed' : c.before}
                  </motion.span>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="text-[12px] leading-relaxed text-neutral-500">
          Illustrative example with made-up brands. Rain OS shows what your product page is missing; it can't guarantee what an AI assistant will recommend.
        </p>
      </div>
    </div>
  );
}

function Status({ tone, text }: { tone: 'bad' | 'good' | 'work' | 'idle'; text: string }) {
  const c = { bad: 'text-rose-300 bg-rose-400/10', good: 'text-teal-300 bg-teal-400/10', work: 'text-white bg-white/10', idle: 'text-neutral-400 bg-white/5' }[tone];
  return (
    <motion.div key={text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className={`rounded-lg px-3 py-2 text-[13px] ${c}`}>
      {text}
    </motion.div>
  );
}
