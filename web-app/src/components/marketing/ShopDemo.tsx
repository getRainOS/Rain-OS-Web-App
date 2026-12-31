import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';

// A shopper asks an AI assistant for a product. The answer compares products on
// stated facts. Rain OS checks the seller's own page against those facts and
// the seller fills the gaps. It never shows the seller "winning" a place in the
// answer: what an assistant recommends is not something Rain OS controls.
// Fictional brands, illustrative only.

type Product = { brand: string; name: string; price: string; rating: string; facts: string; image: string };

const QUESTION = 'best insulated water bottle under $40';

const ANSWER: Product[] = [
  { brand: 'Kestrel Goods', name: 'Summit Bottle', price: '$34', rating: '4.7', facts: '750 ml · Cold 24 h · In stock', image: '/images/shop-demo/bottle-summit.webp' },
  { brand: 'Fernway', name: 'Ridge Flask', price: '$29', rating: '4.6', facts: '600 ml · Cold 20 h · Ships in 1 day', image: '/images/shop-demo/bottle-ridge.webp' },
  { brand: 'Alder & Co.', name: 'Crest Bottle', price: '$38', rating: '4.5', facts: '1 L · Cold 24 h · 3 colours', image: '/images/shop-demo/bottle-crest.webp' },
];
const YOURS = { brand: 'Harbor Goods Co.', name: 'Tidewater Bottle', image: '/images/shop-demo/bottle-yours.webp' };

// What the answer compares on, what the seller's page said, and the fix.
const CHECKS = [
  { label: 'Price', before: 'Only in an image', after: '$32 in the page text' },
  { label: 'Capacity', before: 'Not stated', after: '750 ml' },
  { label: 'How long it keeps cold', before: '"All day"', after: 'Cold 24 h, hot 12 h' },
  { label: 'Stock and delivery', before: 'Missing', after: 'In stock, ships in 2 days' },
  { label: 'Colours', before: '1 of 4 listed', after: 'All 4 listed' },
];

const STEPS = ['A shopper asks', 'AI compares facts', 'Rain OS checks your page', 'You fill the gaps'];

// Scenes and how long each lasts (ms).
const SCENES = [
  { id: 'type', step: 0, ms: 2600 },
  { id: 'answer', step: 1, ms: 4600 },
  { id: 'scan', step: 2, ms: 4200 },
  { id: 'fix', step: 3, ms: 5600 },
] as const;
type SceneId = typeof SCENES[number]['id'];

function ProductCard({ p, delay }: { p: Product; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3"
    >
      <img src={p.image} alt="" loading="lazy" width={56} height={56} className="h-14 w-14 shrink-0 rounded-lg object-cover bg-white" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold text-white">{p.name}</div>
        <div className="text-[12px] text-neutral-400">{p.brand}</div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px]">
          <span className="font-semibold text-white">{p.price}</span>
          <span className="text-amber-300">★ {p.rating}</span>
          <span className="text-teal-200/90">{p.facts}</span>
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
  const scene: SceneId = reduce ? 'fix' : SCENES[i].id;
  const step = reduce ? 3 : SCENES[i].step;

  useEffect(() => {
    if (reduce || !inView) return;
    const t = setTimeout(() => setI(v => (v + 1) % SCENES.length), SCENES[i].ms);
    return () => clearTimeout(t);
  }, [i, inView, reduce]);

  const asking = scene === 'type';
  const checking = scene === 'scan' || scene === 'fix';
  const fixed = scene === 'fix';

  return (
    <div ref={ref}>
      {/* Steps */}
      <ol className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-2">
        {STEPS.map((s, k) => (
          <li key={s} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] transition-colors duration-500 ${k === step ? 'border-teal-400/60 bg-teal-400/10 text-white' : k < step ? 'border-white/15 text-neutral-300' : 'border-white/10 text-neutral-600'}`}>
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${k === step ? 'bg-teal-400 text-black' : 'bg-white/10'}`}>{k + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* Shopper's AI assistant */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b0b] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.7)] overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            <span className="ml-3 text-xs text-neutral-500">AI shopping assistant</span>
          </div>
          <div className="min-h-[400px] space-y-4 p-5">
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-white px-4 py-2.5 text-[14px] text-black">
                {asking ? <Typed key={i} text={QUESTION} ms={SCENES[0].ms - 600} /> : QUESTION}
              </div>
            </div>
            <AnimatePresence mode="wait">
              {!asking && (
                <motion.div key="a" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                  <p className="text-[14px] leading-relaxed text-neutral-300">
                    Here are three insulated bottles under $40. I compared price, capacity, how long they keep drinks cold, and stock:
                  </p>
                  <div className="space-y-2.5">
                    {ANSWER.map((p, k) => <ProductCard key={p.name} p={p} delay={0.15 + k * 0.25} />)}
                  </div>
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="text-[12px] text-neutral-500">
                    Each pick has its facts written out. That is what the assistant can compare.
                  </motion.p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* The seller's page */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#0b0b0b] p-5">
            <div className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">Your product page</div>
            <div className="mt-3 flex items-center gap-3">
              <img src={YOURS.image} alt="" loading="lazy" width={56} height={56} className="h-14 w-14 rounded-lg object-cover bg-white" />
              <div>
                <div className="text-[15px] font-semibold text-white">{YOURS.name}</div>
                <div className="text-[12px] text-neutral-400">{YOURS.brand}</div>
              </div>
            </div>
            <AnimatePresence mode="wait">
              <motion.p key={scene} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 rounded-lg bg-white/[0.05] px-3 py-2 text-[13px] leading-relaxed text-neutral-300">
                {scene === 'type' && 'You sell a bottle like this. What does the assistant find on your page?'}
                {scene === 'answer' && 'The answer compares products on facts. If your page doesn\'t state them, there is nothing to compare.'}
                {scene === 'scan' && 'Rain OS reads your page the way an assistant does and lists what is missing or vague.'}
                {scene === 'fix' && 'Now your page states the same facts the answer compares, in plain text AI can read.'}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className={`rounded-2xl border p-5 transition-colors duration-500 ${checking ? 'border-white/25 bg-white/[0.04]' : 'border-white/10 bg-[#0b0b0b]'}`}>
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">Rain OS product check</span>
              {checking && (
                <span className="text-[13px] text-neutral-400">
                  <motion.span key={String(fixed)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`text-2xl font-semibold ${fixed ? 'text-teal-300' : 'text-rose-300'}`}>{fixed ? 86 : 41}</motion.span> /100
                </span>
              )}
            </div>
            <ul className="mt-4 space-y-2.5">
              {CHECKS.map((c, k) => (
                <li key={c.label} className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="text-neutral-300">{c.label}</span>
                  {checking ? (
                    <motion.span
                      key={String(fixed)}
                      initial={{ opacity: 0, x: 6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: k * 0.3 }}
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${fixed ? 'bg-teal-400/15 text-teal-300' : 'bg-rose-400/15 text-rose-300'}`}
                    >
                      {fixed ? c.after : c.before}
                    </motion.span>
                  ) : <span className="h-4 w-20 rounded-full bg-white/[0.06]" />}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[12px] leading-relaxed text-neutral-500">
            Illustrative example with made-up brands. Rain OS shows what your product page is missing. What an AI assistant
            recommends also depends on the question, other products, reviews and the assistant itself, so a better score is not a promise of a place in the answer.
          </p>
        </div>
      </div>
    </div>
  );
}
