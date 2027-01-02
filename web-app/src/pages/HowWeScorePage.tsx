import React from 'react';
import { useNavigate } from 'react-router-dom';
import MarketingNav from '@/components/marketing/MarketingNav';
import SiteFooter from '@/components/marketing/SiteFooter';

// How the Rain Score is built: what is measured, what is judged, and the weights.
// Kept in step with the scoring code (backend/services/geminiService.ts and readability.ts).

const PILLARS = [
  { name: 'AI Readability', what: 'How easily AI can parse, break up and extract answers from your content.', measured: 'Sentence length, passive voice, vague words, heading count, question and answer structure.', judged: 'Whether each section makes sense on its own and whether sentences are quotable.' },
  { name: 'Digital Authority', what: 'Whether the content shows expertise, trust and sources AI can check.', measured: 'Figures (numbers, percentages, dates) per 100 words, and links to outside sources.', judged: 'Entity clarity, topical depth, freshness and social proof.' },
  { name: 'Conversion Readiness', what: 'Whether the content makes its next step clear to the reader.', measured: 'No rule-based checks. Judged by AI.', judged: 'How clear the next step and the value are.' },
  { name: 'Easy to Quote', what: 'Whether individual passages can be lifted into an answer without losing their meaning.', measured: 'Answers that open a section, and question structure.', judged: 'Whether a passage stands on its own.' },
  { name: 'Product Discoverability', what: 'For online sellers: whether product details are clear to AI.', measured: 'No rule-based checks. Judged by AI.', judged: 'Price, variants and availability clarity.' },
  { name: 'Local Presence', what: 'For local businesses: whether location and listing details are clear.', measured: 'No rule-based checks. Judged by AI.', judged: 'Location, hours, service area and review signals.' },
];

const WEIGHTS = [
  { module: 'General, writers and marketers', ar: '25%', da: '25%', cr: '25%', rr: '25%', pd: '—', lp: '—' },
  { module: 'Developers and vibe coders', ar: '25%', da: '25%', cr: '25%', rr: '25%', pd: '—', lp: '—' },
  { module: 'Online sellers', ar: '20%', da: '20%', cr: '20%', rr: '20%', pd: '20%', lp: '—' },
  { module: 'Local businesses', ar: '20%', da: '20%', cr: '20%', rr: '20%', pd: '—', lp: '20%' },
];

export default function HowWeScorePage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-black text-white">
      <MarketingNav onLoginClick={() => navigate('/')} onGetStartedClick={() => navigate('/')} />
      <main className="mx-auto max-w-4xl px-6 pt-36 pb-24">
        <div className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">How we score</div>
        <h1 className="mt-4 text-4xl md:text-5xl font-semibold tracking-[-0.03em]">How the Rain Score is built</h1>
        <p className="mt-5 text-lg leading-relaxed text-neutral-400">
          The Rain Score measures how readable your content is for AI. It is not a prediction of citations, rankings or sales. Each pillar is scored from 0 to 100, and the overall score is a weighted average of the pillars for your kind of business.
        </p>

        <h2 className="mt-14 text-2xl font-semibold">Overall score</h2>
        <p className="mt-3 text-neutral-400 leading-relaxed">
          The overall score is a weighted average, not a total. The weights add up to 100%, so the overall score always falls between the lowest and highest pillar score. The weights for each kind of business are below. Every lane uses the same core pillars, each judged in terms of that lane's content: for developers, for example, Structure is judged as documentation structure.
        </p>
        <div className="mt-6 overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-white/10 text-neutral-500">
              <tr><th className="p-3 font-medium">Business type</th><th className="p-3 font-medium">Structure</th><th className="p-3 font-medium">Digital Authority</th><th className="p-3 font-medium">Conversion</th><th className="p-3 font-medium">Easy to Quote</th><th className="p-3 font-medium">Product</th><th className="p-3 font-medium">Local</th></tr>
            </thead>
            <tbody className="text-neutral-300">
              {WEIGHTS.map(w => (
                <tr key={w.module} className="border-b border-white/[0.06]">
                  <td className="p-3 text-white">{w.module}</td><td className="p-3">{w.ar}</td><td className="p-3">{w.da}</td><td className="p-3">{w.cr}</td><td className="p-3">{w.rr}</td><td className="p-3">{w.pd}</td><td className="p-3">{w.lp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mt-14 text-2xl font-semibold">What each pillar covers</h2>
        <p className="mt-3 text-neutral-400 leading-relaxed">
          Some checks are rule-based: the same text always gives the same result, such as heading count or figures per 100 words. These measurements are given to an AI model as fixed facts, and the model then scores each pillar, so a pillar score can shift a little between runs. The overall score is then calculated from the pillar scores by formula, using the weights above.
        </p>
        <div className="mt-8 space-y-6">
          {PILLARS.map(p => (
            <div key={p.name} className="rounded-xl border border-white/10 bg-[#0a0a0a] p-6">
              <div className="text-[16px] font-semibold text-white">{p.name}</div>
              <p className="mt-2 text-[14px] text-neutral-400">{p.what}</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2 text-[13px]">
                <div><div className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">Checked by rule</div><p className="mt-1 text-neutral-300">{p.measured}</p></div>
                <div><div className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">Judged by AI</div><p className="mt-1 text-neutral-300">{p.judged}</p></div>
              </div>
            </div>
          ))}
        </div>

        <h2 className="mt-14 text-2xl font-semibold">What the research supports</h2>
        <p className="mt-4 text-neutral-400 leading-relaxed">
          We weight checks by the evidence we can find, and we change them when it changes. Most studies in this field
          show patterns rather than proof of cause, so we treat them as a guide.
        </p>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-neutral-400 leading-relaxed">
          <li>
            <span className="text-white">Specific, sourced facts count most.</span> In the GEO study (Aggarwal et al., KDD 2024),
            adding statistics, quotations and cited sources made pages noticeably more visible in AI answers, while keyword
            stuffing did not help. <a className="underline hover:text-white" href="https://arxiv.org/abs/2311.09735" target="_blank" rel="noreferrer">Read the paper</a>.
          </li>
          <li>
            <span className="text-white">Content must be in the page itself.</span> Measurements of the crawlers behind ChatGPT,
            Claude and Perplexity found they do not run JavaScript, so text that only appears after a script runs may not be seen.
          </li>
          <li>
            <span className="text-white">Markup is a small bonus.</span> A large controlled test found no citation lift from adding
            JSON-LD schema, so facts in the visible text earn more than the same facts in markup.
          </li>
          <li>
            <span className="text-white">llms.txt is optional.</span> Large studies found almost no AI search bot reads it. Coding
            assistants do, so it still counts for developer docs.
          </li>
          <li>
            <span className="text-white">Being mentioned elsewhere matters.</span> Mentions on other sites track AI visibility
            closely. We can't score that from your page, so Is AI Citing Me? shows which sites AI used and where to get mentioned.
          </li>
        </ul>

        <h2 className="mt-14 text-2xl font-semibold">What the score does not show</h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-neutral-400 leading-relaxed">
          <li>The weights are our choice, not a standard.</li>
          <li>Judged parts can change slightly between runs. Re-checking the same text will not always give the same number.</li>
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
