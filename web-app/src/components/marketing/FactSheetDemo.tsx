import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';

// The in-app product fact sheet being filled in, field by field. Same
// sections, labels and example product as the real form (pages/ProductFacts.jsx).

const SECTIONS: { title: string; hint: string; fields: [string, string][] }[] = [
  { title: 'Identity', hint: 'How shopping engines tell your product apart.', fields: [['Product name', 'EcoFlow Yoga Mat'], ['Brand', 'EcoFlow'], ['SKU', 'EF-MAT-01']] },
  { title: 'Price', hint: 'Exact numbers, not "contact us".', fields: [['Price', '89.00 USD'], ['Sale price', '79.00 USD']] },
  { title: 'Specs', hint: 'Facts with units, not adjectives.', fields: [['Materials', 'Natural tree rubber'], ['Dimensions', '183 × 61 cm, 4 mm'], ['Weight', '2.2 kg']] },
  { title: 'Buying', hint: 'The last questions before purchase.', fields: [['Shipping', 'Free over $50, ships in 2 days'], ['Returns', '30-day free returns']] },
];
const FIELDS = SECTIONS.flatMap((s, si) => s.fields.map(f => ({ si, label: f[0], value: f[1] })));
const TOTAL = FIELDS.length;
const STEP_MS = 900;

function Typing({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN(v => Math.min(text.length, v + 1)), Math.max(18, (STEP_MS * 0.6) / text.length));
    return () => clearInterval(t);
  }, [text]);
  return <>{text.slice(0, n)}<span className="ml-px inline-block h-3.5 w-[2px] translate-y-[2px] animate-pulse bg-white/70" /></>;
}

export default function FactSheetDemo() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [filled, setFilled] = useState(reduce ? TOTAL : 0);

  useEffect(() => {
    if (reduce || !inView) return;
    const wait = filled >= TOTAL ? 3600 : STEP_MS;
    const t = setTimeout(() => setFilled(f => (f >= TOTAL ? 0 : f + 1)), wait);
    return () => clearTimeout(t);
  }, [filled, inView, reduce]);

  const done = filled >= TOTAL;
  const activeSection = done ? -1 : FIELDS[filled]?.si;

  return (
    <div ref={ref} className="rounded-2xl border border-white/15 bg-[#0d0d0d] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)] overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div>
          <div className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">Product facts</div>
          <div className="text-sm font-semibold text-white">EcoFlow Yoga Mat</div>
        </div>
        <div className="text-right">
          <div className="text-[12px] text-neutral-400"><span className="font-semibold text-white">{filled}</span> of {TOTAL} facts filled</div>
          <div className="mt-1.5 h-1.5 w-32 rounded-full bg-white/10 overflow-hidden">
            <motion.div className="h-full rounded-full bg-teal-400" animate={{ width: `${(filled / TOTAL) * 100}%` }} transition={{ duration: 0.4 }} />
          </div>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {SECTIONS.map((sec, si) => (
          <fieldset key={sec.title} className={`rounded-xl border px-4 py-3 transition-colors duration-300 ${activeSection === si ? 'border-teal-400/50 bg-teal-400/[0.04]' : 'border-white/10'}`}>
            <legend className="px-1 text-[13px] font-semibold text-white">{sec.title}</legend>
            <p className="mb-2 text-[11px] text-neutral-500">{sec.hint}</p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2">
              {sec.fields.map(([label, value]) => {
                const idx = FIELDS.findIndex(f => f.label === label);
                const state = idx < filled ? 'done' : idx === filled ? 'typing' : 'empty';
                return (
                  <label key={label} className="block">
                    <span className="block text-[11px] text-neutral-400">{label}</span>
                    <span className={`mt-0.5 flex h-7 items-center rounded-md border px-2 text-[12px] ${state === 'typing' ? 'border-teal-400/60 text-white' : state === 'done' ? 'border-white/15 text-white' : 'border-white/10 text-neutral-700'}`}>
                      {state === 'done' ? value : state === 'typing' && inView && !reduce ? <Typing key={filled} text={value} /> : ''}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className={`flex items-center gap-2 border-t border-white/10 px-5 py-3 text-[12px] transition-colors duration-300 ${done ? 'text-teal-300' : 'text-neutral-500'}`}>
        <Check className="h-3.5 w-3.5" />
        {done ? 'Saved. Product structured data generated from these facts.' : 'Structured data is generated from these facts when you save.'}
      </div>
    </div>
  );
}
