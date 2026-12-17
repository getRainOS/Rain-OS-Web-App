import { LaneProgressSection } from '../components/marketing/LaneSections';
import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight, Code2, BookOpen, GitBranch, Layers, Search,
  FileCode, Cpu, CheckCircle2, Terminal, Link2, AlertCircle, FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MarketingNav from '@/components/marketing/MarketingNav';

import SiteFooter from '@/components/marketing/SiteFooter';
import { FAQ } from '@/components/marketing/MarketingComponents';
const docSignals = [
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.2)',
    Icon: Layers,
    name: 'Navigation Structure',
    desc: 'Clear hierarchy, table of contents signals, and logical section ordering — the foundation of AI-parseable documentation.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.2)',
    Icon: Code2,
    name: 'Code Example Quality',
    desc: 'Self-contained, labeled, runnable code blocks. AI answers developer questions with examples, so incomplete snippets are hard to use.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.2)',
    Icon: Terminal,
    name: 'Step Determinism',
    desc: 'Numbered, unambiguous instructions. Vague steps like "configure as needed" are unfollowable for AI — and for developers.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.2)',
    Icon: FileCode,
    name: 'API Reference Completeness',
    desc: 'Parameters, types, return values, and examples for every endpoint. Missing any of these leaves AI guessing.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.08)',
    border: 'rgba(255,255,255,0.18)',
    Icon: BookOpen,
    name: 'Getting Started Clarity',
    desc: 'A clear entry path: prerequisites, first command, expected output. Without this, AI can\'t confidently guide a developer to success.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.08)',
    border: 'rgba(255,255,255,0.18)',
    Icon: AlertCircle,
    name: 'Error Recovery Coverage',
    desc: 'Common errors, their causes, and their fixes. AI frequently gets asked "why is X failing?" — if your docs don\'t answer it, AI guesses.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.08)',
    border: 'rgba(255,255,255,0.18)',
    Icon: Search,
    name: 'Search Snippet Quality',
    desc: 'Can AI extract a one-sentence answer to "how do I do X?" from your docs? Short, direct answers are the easiest for AI to quote.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.08)',
    border: 'rgba(255,255,255,0.18)',
    Icon: Link2,
    name: 'Cross-Reference Quality',
    desc: 'Related concepts linked and mentioned in context. Isolated pages score lower — AI navigates your docs like a graph.',
  },
];

const docPillars = [
  { name: 'Structure', desc: 'For docs: navigation, a table of contents and a clear getting-started path, so AI can find its way through.' },
  { name: 'Digital Authority', desc: 'For docs: complete API references, error coverage and versioning, the details AI needs to answer accurately.' },
  { name: 'Conversion Readiness', desc: 'For docs: code examples that run and steps that are exact, so a reader can act on the answer.' },
  { name: 'Easy to Quote', desc: 'For docs: how easily AI can pull a single answer, such as how to do one task, out of the page.' },
];

const fileTypes = [
  { icon: FileText, label: 'README.md', desc: 'Project overview & setup' },
  { icon: FileCode, label: 'OpenAPI / Swagger', desc: 'API endpoint specs' },
  { icon: GitBranch, label: 'CHANGELOG.md', desc: 'Version history & freshness' },
  { icon: BookOpen, label: 'Docs pages / MDX', desc: 'Guides, tutorials, how-tos' },
  { icon: Terminal, label: 'llms.txt', desc: 'A docs map coding assistants read' },
  { icon: Code2, label: 'Code comments', desc: 'Inline documentation quality' },
];

const steps = [
  { num: '01', title: 'Paste your documentation', desc: 'Paste in your README, API reference, guide, or any technical documentation.' },
  { num: '02', title: 'Get your Documentation Score', desc: 'See structure, clarity, and retrievability scores with specific fixes ranked by impact.' },
  { num: '03', title: 'Fix and re-score', desc: 'Apply the fixes and run the check again to see what changed.' },
];

const DEV_FAQS = [
  { q: "Does Rain OS work with my repository?", a: "Yes. Connect a GitHub repository and Repo Analysis checks how easily AI can read and explain your project, including the README and package details." },
  { q: "Can it push fixes to GitHub?", a: "Yes. Once you have reviewed the suggested changes, you can push them to GitHub from the same screen." },
  { q: "Does it check documentation?", a: "Yes. Paste your README or docs, or connect the repository, and the documentation is scored with the same pillars as any page." },
  { q: "Will AI read a site that only builds in the browser?", a: "Often not well. Pages that only render with JavaScript can look blank to AI crawlers. The URL scan flags this so you can fix it." },
]


export default function Developers() {
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col min-h-screen relative z-10 selection:bg-white/[0.08]">
      <MarketingNav onGetStartedClick={() => navigate('/login')} onLoginClick={() => navigate('/login?mode=login')} />

      <main className="flex-grow">
        <section className="pt-44 pb-28 relative z-10 px-6 overflow-hidden">
          {/* Hero motif: the stacked layers, drawn as faint outlines behind the headline. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 420"
            className="pointer-events-none absolute left-1/2 top-6 w-[760px] max-w-none -translate-x-1/2"
            style={{
              maskImage: 'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.4) 30%, transparent 60%)',
              WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.4) 30%, transparent 60%)',
            }}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d={`M300 ${40 + i * 52} L560 ${150 + i * 52} L300 ${260 + i * 52} L40 ${150 + i * 52} Z`}
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1"
              />
            ))}
          </svg>
          <div className="relative max-w-4xl mx-auto text-center space-y-8">
            <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500 mb-5">For developers</p>
              <h1
                className="text-4xl md:text-5xl font-semibold leading-[1.08] text-white mb-6"
                style={{ letterSpacing: '-0.04em' }}
              >
                Make your docs{' '}
                <span
                  className="text-transparent bg-clip-text"
                  style={{ backgroundImage: 'linear-gradient(135deg, #e5e5e5, #e5e5e5)' }}
                >
                  easy for AI to use.
                </span>
              </h1>

              <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
                AI answers questions about your project from your docs. Rain OS scores how clearly it can read them and shows what to fix.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="flex flex-wrap items-center justify-center gap-3"
            >
              {['API Documentation', 'README Files', 'SDKs & Libraries', 'Open Source', 'Developer Tools'].map(
                (label) => (
                  <span
                    key={label}
                    className="px-5 py-2 rounded-md text-sm font-semibold"
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      color: '#e5e5e5',
                    }}
                  >
                    {label}
                  </span>
                )
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2"
            >
              <button
                onClick={() => navigate('/login')}
                className="flex items-center gap-2 text-black rounded-xl px-8 py-3.5 text-sm font-bold transition-all hover:scale-105 active:scale-95 group"
                style={{ background: 'var(--cyan)' }}
              >
                Score your docs free
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <a href="/repo-analysis" className="text-sm font-medium text-neutral-400 hover:text-white transition-colors">
                Or scan your GitHub repo, also free →
              </a>
            </motion.div>
          </div>
        </section>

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
                Developers ask AI first. Your docs are what it reads.
              </h2>
              <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
                Developers now ask ChatGPT, Claude or their code editor how to use a tool. The AI answers from your README and docs. If those are unclear, so is its answer.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { label: 'The old assumption', body: 'Developers read docs. Write them clearly and people will find them via search.', dim: true },
                { label: 'What\'s changed', body: 'Developers ask AI first, in a chat or right in their editor. AI reads your docs and answers from what it understands.', highlight: true },
                { label: 'The Rain OS approach', body: 'Score your README, API docs, and guides for AI readability. Fix structure, clarity and snippet quality.', dim: false },
              ].map((c, i) => (
                <motion.div
                  key={c.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className={`border-t-2 pt-6 ${c.dim ? 'border-white/10' : c.highlight ? 'border-white/40' : 'border-white'}`}
                >
                  <p className={`text-lg font-bold mb-2 ${c.highlight ? 'text-white' : c.dim ? 'text-neutral-600' : 'text-white'}`}>
                    {c.label}
                  </p>
                  <p className={`text-base md:text-lg leading-relaxed ${c.dim ? 'text-neutral-600' : 'text-neutral-400'}`}>{c.body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-12"
            >
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">
                Documentation Scoring Framework
              </span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">
                Four core pillars, weighted equally, for developer docs.
              </h2>
              <p className="text-neutral-400 max-w-xl leading-relaxed">
                The same four pillars as every Rain OS analysis, each worth a quarter of the score. For developer content, each one is judged in documentation terms.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Four layers, one per pillar, stacked from the top. */}
              <motion.div
                animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
                transition={{ duration: 6, delay: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              >
              <svg viewBox="0 0 340 330" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label="Four stacked layers, one for each pillar.">
                {[
                  { y: 70, fill: '#ffffff' },
                  { y: 135, fill: '#c9c9c9' },
                  { y: 200, fill: '#8a8a8a' },
                  { y: 265, fill: '#4a4a4a' },
                ].slice().reverse().map((l, ri, arr) => {
                  const i = arr.length - 1 - ri;
                  return (
                    <motion.g
                      key={i}
                      initial={{ opacity: 0, y: -40 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 1.6, delay: 0.3 * (3 - i), ease: [0.22, 1, 0.36, 1] }}
                    >
                      <path
                        d={`M170 ${l.y - 55} L300 ${l.y} L170 ${l.y + 55} L40 ${l.y} Z`}
                        fill={l.fill}
                        fillOpacity={0.92}
                        stroke={l.fill}
                        strokeWidth={10}
                        strokeLinejoin="round"
                      />
                      <text x="170" y={l.y + 6} textAnchor="middle" fontSize="18" fontWeight="700" fill={i < 2 ? '#000000' : '#ffffff'}>
                        {String(i + 1).padStart(2, '0')}
                      </text>
                    </motion.g>
                  );
                })}
              </svg>
              </motion.div>

              <ol className="border-t border-white/10">
                {docPillars.map((p, i) => (
                  <li key={p.name} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-white/10 py-6">
                    <span className="font-mono text-sm text-neutral-500 pt-1">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-xl font-semibold text-white">{p.name}</h3>
                        <span className="font-mono text-sm text-neutral-500">25%</span>
                      </div>
                      <p className="mt-2 text-base md:text-lg text-neutral-400 leading-relaxed">{p.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-12"
            >
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">8 signals scored</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">What we analyze</h2>
              <p className="text-neutral-400 max-w-xl leading-relaxed">
                Each signal is something you can check and fix in your docs.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {docSignals.map((p, i) => (
                <motion.div
                  key={p.name}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.06 }}
                  className="flex items-start gap-5 rounded-2xl border border-white/10 bg-white/[0.02] p-8 hover:border-white/20 transition-colors"
                >
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: p.bg, border: `1px solid ${p.border}` }}>
                    <p.Icon className="w-6 h-6" style={{ color: p.color }} />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">{p.name}</h3>
                    <p className="text-base md:text-lg text-neutral-400 leading-relaxed">{p.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-12 text-center"
            >
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Works with</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white">Analyze any doc format</h2>
            </motion.div>

            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-white/10">
              {fileTypes.map(f => (
                <div key={f.label} className="flex items-baseline justify-between gap-6 border-b border-white/10 py-5">
                  <dt className="font-mono text-base md:text-lg text-white">{f.label}</dt>
                  <dd className="text-right text-base md:text-lg text-neutral-400">{f.desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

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
              <h2 className="text-3xl md:text-4xl font-semibold text-white">Three steps to check and improve your docs</h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {steps.map((s, i) => (
                <motion.div
                  key={s.num}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="text-center"
                >
                  <span className="text-5xl font-bold text-white/[0.06] block mb-4">{s.num}</span>
                  <h3 className="text-base font-semibold text-white mb-2">{s.title}</h3>
                  <p className="text-sm text-neutral-400 leading-relaxed">{s.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-28 px-6 border-t border-white/[0.06] relative overflow-hidden">
          <div className="max-w-2xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">
                Ship docs AI can read.
              </h2>
              <p className="text-neutral-400 text-lg mb-8 leading-relaxed">
                Paste your README or scan your GitHub repo to see how clearly AI reads it, and what to fix. Free to start.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={() => navigate('/login')}
                  className="flex items-center gap-2 text-black rounded-xl px-8 py-4 text-sm font-bold transition-all hover:scale-105 active:scale-95 group"
                  style={{ background: 'var(--cyan)' }}
                >
                  Score your docs free
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
                <a
                  href="/repo-analysis"
                  className="text-sm font-medium text-neutral-400 hover:text-white transition-colors"
                >
                  Connect your GitHub repo →
                </a>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <LaneProgressSection />
      <FAQ items={DEV_FAQS} title="Questions developers ask" />
      <SiteFooter />
    </div>
  );
}
