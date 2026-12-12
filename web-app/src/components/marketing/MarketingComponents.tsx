import { useLiveEngines, joinNames } from '@/lib/liveEngines';
import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { 
  BrainCircuit, ShieldCheck, MousePointerClick, SearchCheck, Network, Target, 
  Sparkles, FileJson, Layers, Cpu, Users, Globe2, AlertTriangle, Shield,
  Search, Plus, Minus, CheckCircle2,
  FileText, Globe, GitBranch, ArrowRight, Lock, MapPin, BadgeCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export const HybridFuture = () => {
  const reduce = useReducedMotion();
  return (
    <section id="hybrid-future" className="py-24 relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
          className="flex flex-col items-center mb-24 relative"
        >
          <div className="mb-14 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-semibold text-white md:text-5xl">Write for people and for machines</h2>
            <p className="leading-relaxed text-neutral-400">
              Content writers have always written for people. AI tools read your page too: they pull out facts, names and the reasoning behind a claim before they decide what to cite. rain OS shows how machines read your content, and what to change so it still reads well to people.
            </p>
            <p className="mt-4 leading-relaxed text-neutral-400">
              Good AI-readable content is good SEO. Clear structure, direct answers and named facts help search engines and AI tools alike. rain OS does not replace SEO. It covers the part that keyword tools do not measure.
            </p>
          </div>

          <div className="relative flex h-[300px] w-full max-w-2xl items-center justify-center mx-auto">
            {/* Slow orbit behind everything; still for reduced-motion visitors. */}
            <motion.div
              aria-hidden="true"
              className="absolute h-[300px] w-[300px] rounded-full border border-dashed border-white/10"
              animate={reduce ? undefined : { rotate: 360 }}
              transition={{ duration: 80, repeat: Infinity, ease: 'linear' }}
            />

            {/* Soft glow where the two circles overlap. */}
            <div
              aria-hidden="true"
              className="absolute h-44 w-44 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.14), rgba(255,255,255,0) 70%)', filter: 'blur(6px)' }}
            />

            <motion.div
              initial={reduce ? false : { x: -90, opacity: 0 }}
              whileInView={{ x: -64, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="absolute z-10 flex h-48 w-48 items-center justify-center rounded-full border border-white/15"
              style={{ background: 'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.10), rgba(255,255,255,0.01) 70%)', boxShadow: '0 0 60px rgba(255,255,255,0.05)' }}
            >
              <Users className="h-8 w-8 text-neutral-200" strokeWidth={1.5} />
            </motion.div>
            <motion.div
              initial={reduce ? false : { x: -90, opacity: 0 }}
              whileInView={{ x: -64, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.2, delay: 0.9 }}
              className="pointer-events-none absolute -translate-y-32 z-20 flex flex-col items-center"
            >
              <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-400" style={{ fontFamily: "'Geist Mono', ui-monospace, monospace" }}>Humans</span>
            </motion.div>

            <motion.div
              initial={reduce ? false : { x: 90, opacity: 0 }}
              whileInView={{ x: 64, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="absolute z-10 flex h-48 w-48 items-center justify-center rounded-full border border-white/15"
              style={{ background: 'radial-gradient(circle at 70% 25%, rgba(255,255,255,0.10), rgba(255,255,255,0.01) 70%)', boxShadow: '0 0 60px rgba(255,255,255,0.05)' }}
            >
              <Cpu className="h-8 w-8 text-neutral-200" strokeWidth={1.5} />
            </motion.div>
            <motion.div
              initial={reduce ? false : { x: 90, opacity: 0 }}
              whileInView={{ x: 64, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.2, delay: 0.9 }}
              className="pointer-events-none absolute -translate-y-32 z-20 flex flex-col items-center"
            >
              <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-400" style={{ fontFamily: "'Geist Mono', ui-monospace, monospace" }}>Machines</span>
            </motion.div>

            <div
              className="relative z-30 flex h-24 w-24 flex-col items-center justify-center rounded-full border border-white/25"
              style={{ background: 'radial-gradient(circle at 50% 30%, #3a3a3a, #0a0a0a 75%)', boxShadow: '0 0 40px rgba(255,255,255,0.18), inset 0 1px 0 rgba(255,255,255,0.12)' }}
            >
              <span className="text-sm font-bold leading-none text-white">rain OS</span>
              <div className="my-1.5 h-px w-10 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.1 }} className="card-gradient rounded-3xl p-8 hover:border-white/20 transition-all">
            <Globe2 className="w-8 h-8 text-neutral-400 mb-6" />
            <h3 className="text-2xl font-bold text-white mb-4">The Old Way (SEO)</h3>
            <p className="text-neutral-400 leading-relaxed">Traditional SEO focuses on keywords and backlinks. It works for Google, but fails when AI models try to extract facts and logic from your content.</p>
          </motion.div>
          
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }} className="card-gradient rounded-3xl p-8 hover:border-white/20 transition-all relative overflow-hidden">
            <AlertTriangle className="w-8 h-8 text-white mb-6" />
            <h3 className="text-2xl font-bold text-white mb-4">The Hybrid Gap</h3>
            <p className="text-neutral-400 leading-relaxed relative z-10">Content that reads well to humans often falls apart when AI crawlers parse it. Long sentences, buried answers, missing structure, no clear entities — if LLMs can't extract your key points, they won't cite your article or recommend your landing page. Meanwhile, marketing agencies are churning out content that never gets found.</p>
          </motion.div>
          
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.3 }} className="card-gradient rounded-3xl p-8 hover:border-white/30 transition-all">
            <Shield className="w-8 h-8 text-white mb-6" />
            <h3 className="text-2xl font-bold text-white mb-4">The rain OS Standard</h3>
            <p className="text-neutral-400 leading-relaxed">We bridge the gap. We check that your content is structured for AI extraction, and show what to fix, while keeping the traditional SEO benefits.</p>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export const LocalBusinessBadge = () => {
  return (
    <a
      href="/local-business"
      className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-black transition-all hover:scale-105 active:scale-95"
      style={{ background: 'var(--cyan)' }}
    >
      <MapPin className="w-4 h-4" />
      Local Businesses →
    </a>
  );
};

export const FourPillars = () => {
  const pillars = [
    {
      name: 'Structure',
      weight: 'Core pillar',
      tagline: 'Can AI actually read your source?',
      description: 'Vibe-coded sites render great in a browser, but AI crawlers read the raw HTML. This scores how well your source actually translates into machine-extractable answers — the #1 gap in AI-generated sites.',
      color: 'white',
      glowColor: 'rgba(255,255,255,0.25)',
      borderColor: 'white/50',
      viaColor: 'via-white/20',
      bgColor: 'bg-white/20',
      dotColor: 'bg-white',
      Icon: BrainCircuit,
      scores: ['Structural Clarity', 'Answer-First Formatting', 'Semantic Precision', 'Context Sufficiency', 'Section Concept Isolation'],
    },
    {
      name: 'Digital Authority',
      weight: 'Core pillar',
      tagline: 'Is your site a source AI will name?',
      description: 'AI tools built your site fast, but they skipped the trust markup. This pillar scores the schema, entity clarity, and credibility signals that make AI engines trust your domain enough to name it.',
      color: 'white',
      glowColor: 'rgba(255,255,255,0.25)',
      borderColor: 'white/50',
      viaColor: 'via-white/20',
      bgColor: 'bg-white/[0.05]',
      dotColor: 'bg-white',
      Icon: ShieldCheck,
      scores: ['Citation Signals', 'Entity Clarity', 'Topical Authority', 'Freshness Signals', 'Social Proof Markup'],
    },
    {
      name: 'Conversion Readiness',
      weight: 'Core pillar',
      tagline: 'Does your site convert AI-referred visitors?',
      description: "Getting traffic from AI is only half the job. This pillar scores whether your site's copy actually converts that traffic — CTA clarity, trust proof, and friction that vibe-coded landing pages routinely miss.",
      color: 'white',
      glowColor: 'rgba(255,255,255,0.2)',
      borderColor: 'white/50',
      viaColor: 'via-white/20',
      bgColor: 'bg-white/[0.05]',
      dotColor: 'bg-white',
      Icon: MousePointerClick,
      scores: ['CTA Clarity', 'Trust Signals', 'Value Proposition', 'Friction Reduction'],
    },
    {
      name: 'Easy to Quote',
      weight: 'Core pillar',
      tagline: 'Can AI retrieval systems find and synthesize your content?',
      description: 'Easy to Quote measures how easily AI can pull a clear, specific fact from your page and mention your business for it. It checks information density, clear sections, and structured Q&A.',
      color: 'white',
      glowColor: 'rgba(255,255,255,0.2)',
      borderColor: 'white/50',
      viaColor: 'via-white/20',
      bgColor: 'bg-white/[0.05]',
      dotColor: 'bg-white',
      Icon: Layers,
      scores: ['Information Density', 'Semantic Mapping', 'Narrative Nuance', 'Hierarchical Formatting', 'Explicit Q&A', 'Authority Signals'],
    },
  ];

  return (
    <section id="five-pillars" className="py-24 relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Your AI Built Your Product Or Website</span>
          <h2 className="text-3xl md:text-5xl font-semibold text-white mb-4">Now Optimize For AI Search</h2>
          <p className="text-neutral-400 max-w-2xl mx-auto">The Structure pillar measures how easily ChatGPT, Perplexity, and Gemini can extract answers from your raw content. It is the #1 factor in whether AI cites you or skips you. We score it — plus Authority and Conversion — so you own the answers that matter.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pillars.map((p, i) => (
            <motion.div
              key={p.name}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.1 }}
              whileHover={{ y: -6, scale: 1.01 }}
              className={`group bg-surface/30 backdrop-blur-xl border border-white/10 rounded-[32px] p-8 transition-all duration-500 hover:border-${p.borderColor} relative overflow-hidden`}
            >
              <div className={`absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent ${p.viaColor} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

              <div className="flex items-start justify-between mb-6">
                <div className={`w-12 h-12 rounded-2xl ${p.bgColor} flex items-center justify-center`}>
                  <p.Icon className={`w-6 h-6 text-${p.color}`} />
                </div>
                <span className={`text-xs font-bold text-${p.color} bg-${p.color.replace('400','500')}/10 border border-${p.color.replace('400','500')}/20 px-3 py-1 rounded-full`}>{p.weight}</span>
              </div>

              <h3 className={`text-2xl font-bold text-${p.color} mb-1`}>{p.name}</h3>
              <p className="text-neutral-500 text-sm font-medium mb-4 italic">{p.tagline}</p>
              <p className="text-neutral-400 mb-6 leading-relaxed text-sm">{p.description}</p>

              <ul className="space-y-2">
                {p.scores.map((s, j) => (
                  <li key={j} className="flex items-center text-sm text-neutral-300">
                    <span className={`w-1.5 h-1.5 rounded-full ${p.dotColor} mr-3 shrink-0`} /> {s}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const FeatureGrid = () => {
  return (
    <section id="features" className="py-24 relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Under the Hood</span>
          <h2 className="text-3xl md:text-5xl font-semibold text-white mb-4">Deeper signals we check</h2>
          <p className="text-neutral-400 max-w-2xl mx-auto">rain OS also checks signals that sit beneath the four pillars, from how clearly each sentence states a fact to how well your content matches the questions people ask.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="md:col-span-2 bg-gradient-to-br from-white/[0.08] to-white/[0.02] border border-white/10 backdrop-blur-sm rounded-3xl p-8 relative overflow-hidden group hover:border-white/30 transition-all duration-300">
            <BrainCircuit className="absolute -right-10 -bottom-10 w-64 h-64 text-white opacity-5 group-hover:opacity-10 transition-opacity duration-500" />
            <BrainCircuit className="w-8 h-8 text-white mb-6 relative z-10" />
            <h3 className="text-2xl font-bold text-white mb-4 relative z-10">Clear facts</h3>
            <p className="text-neutral-400 mb-6 relative z-10 max-w-md">AI pulls out facts, not feelings. We score how clear each sentence is, and flag the vague ones that are hard to cite.</p>
            <div className="bg-midnight/50 rounded-xl p-4 border border-white/5 relative z-10">
              <div className="flex items-center gap-2 text-sm text-white line-through mb-2"><span className="w-2 h-2 rounded-full bg-white" /> "We've seen some really significant growth recently"</div>
              <div className="flex items-center gap-2 text-sm text-white"><span className="w-2 h-2 rounded-full bg-white" /> "Revenue grew 34% quarter-over-quarter in Q2 2025"</div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.1 }} className="bg-surface/40 border border-white/10 backdrop-blur-sm rounded-3xl p-8 hover:border-white/10 transition-all duration-300">
            <Layers className="w-8 h-8 text-white mb-6" />
            <h3 className="text-xl font-bold text-white mb-4">Clean sections</h3>
            <p className="text-neutral-400 text-sm">Most AI systems read content in pieces. We score whether each section stands on its own and answers one thing.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }} className="bg-surface/40 border border-white/10 backdrop-blur-sm rounded-3xl p-8 hover:border-white/10 transition-all duration-300">
            <SearchCheck className="w-8 h-8 text-white mb-6" />
            <h3 className="text-xl font-bold text-white mb-4">New information</h3>
            <p className="text-neutral-400 text-sm">AI already knows what's common. We score how much new, specific information your content adds. The more it adds, the more likely AI is to name and link you over a generic source.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.3 }} className="bg-surface/40 border border-white/10 backdrop-blur-sm rounded-3xl p-8 hover:border-white/10 transition-all duration-300">
            <Network className="w-8 h-8 text-white mb-6" />
            <h3 className="text-xl font-bold text-white mb-4">Matches real questions</h3>
            <p className="text-neutral-400 text-sm">We compare your content with the questions people ask AI about your topic. If it doesn't match those questions, AI is less likely to find it.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.4 }} className="bg-surface/40 border border-white/10 backdrop-blur-sm rounded-3xl p-8 hover:border-white/10 transition-all duration-300">
            <Target className="w-8 h-8 text-white mb-6" />
            <h3 className="text-xl font-bold text-white mb-4">Less repetition</h3>
            <p className="text-neutral-400 text-sm">Repeated or padded writing makes it harder for AI to tell what you mean. We score how much repetition there is, so you can cut it.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.5 }} className="md:col-span-2 bg-gradient-to-br from-white/20/[0.05] to-surface/50 border border-white/10 backdrop-blur-sm rounded-3xl p-8 hover:border-white/10 transition-all duration-300">
            <Sparkles className="w-8 h-8 text-white mb-6" />
            <h3 className="text-2xl font-bold text-white mb-4">Rewrite help</h3>
            <p className="text-neutral-400 max-w-md">Don't just see the problem — fix it. Built-in tools suggest improved titles, generate meta descriptions, summarize for AI snippets, and rewrite vague sentences into citable facts. All without losing your voice.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.6 }} className="bg-surface/40 border border-white/10 backdrop-blur-sm rounded-3xl p-8 hover:border-white/10 transition-all duration-300">
            <FileJson className="w-8 h-8 text-white mb-6" />
            <h3 className="text-xl font-bold text-white mb-4">Images explained</h3>
            <p className="text-neutral-400 text-sm">AI can't see images or tables unless they're described in text. We check that each one has a description AI can read.</p>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export const ReadabilityIntelligence = () => {
  return (
    <section className="py-24 relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
            <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block flex items-center gap-2">
              <Layers className="w-4 h-4" /> Readability Intelligence
            </span>
            <h2 className="text-3xl md:text-5xl font-semibold text-white mb-6 leading-[1.1]">
              Built for the AI Era, <br/><span className="text-neutral-500">Not 2015.</span>
            </h2>
            <p className="text-neutral-400 leading-relaxed mb-8">
              Traditional SEO tools measure keyword density and Flesch-Kincaid reading scores. But LLMs don't read like humans. They process tokens, entities, and semantic relationships.
            </p>
            <div className="border-l-2 border-white pl-6 py-2 mb-12">
              <div className="flex items-center gap-2 text-white font-medium mb-2">
                <Sparkles className="w-4 h-4 text-white" /> Clear pages make good SEO and good AI readability.
              </div>
              <p className="text-neutral-400 text-sm">When you optimize for machine extraction, human readability naturally improves. It's a win-win.</p>
            </div>

            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-neutral-300">Standard Content (Fluff)</span>
                  <span className="text-white font-mono">32% confidence</span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-2 mb-2">
                  <div className="bg-white/[0.08] h-2 rounded-full" style={{ width: '32%' }} />
                </div>
                <p className="text-xs text-neutral-500 italic">"We saw some significant growth recently..."</p>
              </div>
              
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-white font-medium">rain OS Optimized (Facts)</span>
                  <span className="text-white font-mono font-bold">98% confidence</span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-2 mb-2 relative">
                  <div className="bg-white h-2 rounded-full" style={{ width: '98%' }} />
                </div>
                <p className="text-xs text-neutral-300 font-medium flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  "Revenue increased by 24% in Q3 2024."
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="relative h-[400px] flex items-center justify-center">
            <div className="absolute inset-0 border-2 border-dashed border-white/10 rounded-full animate-[spin_60s_linear_infinite]" />
            
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface border border-white/10 rounded-2xl p-4">
              <Search className="w-6 h-6 text-white" />
              <div className="text-xs font-bold text-white mt-2 text-center">SEO</div>
            </div>

            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 bg-surface border border-white/10 rounded-2xl p-4">
              <BrainCircuit className="w-6 h-6 text-white" />
              <div className="text-xs font-bold text-white mt-2 text-center">AEO</div>
            </div>

            <div className="absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
              <div className="text-xs font-bold text-neutral-400 mb-2 uppercase tracking-wider">Feeds</div>
              <div className="w-px h-16 bg-gradient-to-b from-white to-white/20 relative">
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2 h-2 border-b-2 border-r-2 border-white/20 transform rotate-45" />
              </div>
            </div>

            <div className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
              <div className="w-px h-16 bg-gradient-to-t from-white/20 to-white relative mb-2">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 border-t-2 border-l-2 border-white transform rotate-45" />
              </div>
              <div className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Strengthens</div>
            </div>

            <div className="w-32 h-32 bg-white rounded-full flex flex-col items-center justify-center z-10">
              <span className="font-bold text-midnight text-lg">rain OS</span>
              <div className="w-12 h-px bg-neutral-200 my-2" />
              <Sparkles className="w-5 h-5 text-white" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export const ComparisonTable = () => {
  const features = [
    { name: 'Keyword & Readability Scoring', seo: true, rain: true },
    { name: 'AI Readability Score (how easily AI reads your page)', seo: false, rain: true },
    { name: 'Digital Authority & Trust Signals', seo: false, rain: true },
    { name: 'Conversion Readiness Analysis', seo: false, rain: true },
    { name: 'Product Discoverability for AI Shopping', seo: false, rain: true },
    { name: 'Easy-to-Quote Score', seo: false, rain: true },
    { name: 'Information Gain Score', seo: false, rain: true },
    { name: 'Query Alignment Score', seo: false, rain: true },
    { name: 'Semantic Redundancy Detection', seo: false, rain: true },
    { name: 'Multimodal Readiness Check', seo: false, rain: true },
  ];

  return (
    <section className="py-24 relative z-10">
      <div className="max-w-4xl mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
          <div className="bg-surface/40 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-sm">
            <div className="grid grid-cols-3 border-b border-white/10 bg-white/5">
              <div className="p-6 font-bold text-white">Feature</div>
              <div className="p-6 font-bold text-neutral-400 text-center">Traditional SEO</div>
              <div className="p-6 font-bold text-white text-center bg-white/5 border-x border-white/5">rain OS</div>
            </div>
            
            {features.map((f, i) => (
              <div key={i} className="grid grid-cols-3 border-b border-white/5 last:border-0 group hover:bg-white/[0.02] transition-colors">
                <div className="p-6 flex items-center gap-2 text-neutral-300">
                  {f.name}
                </div>
                <div className="p-6 flex items-center justify-center">
                  {f.seo ? <span className="text-neutral-500">✓</span> : <span className="text-neutral-700">✕</span>}
                </div>
                <div className="p-6 flex items-center justify-center bg-white/5 border-x border-white/5">
                  {f.rain ? <span className="text-white font-bold">✓</span> : <span className="text-neutral-700">✕</span>}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export const Pricing = () => {
  type PlanFeature = { label: string; included: boolean };
  type Plan = {
    plan: string; price: string; period?: string; checkCount: string;
    description: string; buttonText: string; isPopular?: boolean;
    accentColor: string; features: PlanFeature[];
  };
  const plans: Plan[] = [
    {
      plan: "Free", price: "$0", checkCount: "5 analyses to start",
      accentColor: "#a3a3a3",
      description: "Try rain OS and see how AI reads your content — no credit card needed.",
      buttonText: "Get Started",
      features: [
        { label: "Content Optimizer", included: true },
        { label: "Every pillar for your lane", included: true },
        { label: "Actionable recommendations", included: true },
        { label: "URL Scanner", included: false },
        { label: "Repo Analysis (GitHub)", included: false },
        { label: "Is AI Citing Me?", included: false },
        { label: "Weekly citation tracking", included: false },
        { label: "How AI Describes Me", included: false },
        { label: "Who AI Recommends", included: false },
      ]
    },
    {
      plan: "Pro", price: "$29", period: "/ mo", checkCount: "200 analyses / month", isPopular: true,
      accentColor: "#e5e5e5",
      description: "Everything in Free, plus checks of whether AI links to you on ChatGPT, Google AI Overviews, AI Mode, Gemini, Perplexity and Claude.",
      buttonText: "Get Started",
      features: [
        { label: "Everything in Free", included: true },
        { label: "Content Optimizer", included: true },
        { label: "URL Scanner", included: true },
        { label: "Repo Analysis (GitHub)", included: true },
        { label: "Is AI Citing Me? on 6 AI tools", included: true },
        { label: "Weekly tracking of AI links (10 questions)", included: true },
        { label: "Check from any US state or country", included: true },
        { label: "Local checks: Google Business Profile, reviews, Maps", included: true },
        { label: "Quick Tools — titles, meta, summarize", included: true },
        { label: "Score History", included: true },
        { label: "How AI Describes Me", included: false },
        { label: "Who AI Recommends", included: false },
      ]
    },
    {
      plan: "Business", price: "$99", period: "/ mo", checkCount: "500 analyses / month",
      accentColor: "#e5e5e5",
      description: "More questions and weekly checks, for a business that wants to watch its AI presence closely.",
      buttonText: "Get Started",
      features: [
        { label: "Everything in Pro", included: true },
        { label: "Is AI Citing Me?", included: true },
        { label: "Weekly tracking of AI links (30 questions)", included: true },
        { label: "How AI Describes Me on each AI tool we check", included: true },
        { label: "Who AI Recommends on each AI tool we check", included: true },
      ]
    }
  ];

  return (
    <section id="pricing" className="py-16 relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {plans.map((p, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.1 }}
              className={`relative bg-surface/40 border border-white/10 rounded-3xl p-8 backdrop-blur-sm flex flex-col h-full ${p.isPopular ? '-mt-4 mb-4 bg-neutral-700/10' : ''}`}
            >
              {p.isPopular && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider z-10">Best Value</div>
              )}
              
              <div className="relative z-10 flex-grow">
                <h3 className="text-xl font-bold text-white mb-2">{p.plan}</h3>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-4xl font-bold text-white">{p.price}</span>
                  {p.period && <span className="text-neutral-500 text-sm">{p.period}</span>}
                </div>
                <p className="text-neutral-400 text-sm mb-6">{p.description}</p>
                
                <a
                  href="/login"
                  className={`block w-full text-center py-3 rounded-lg font-medium transition-colors mb-8 ${p.isPopular ? 'text-black' : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'}`}
                  style={p.isPopular ? { background: '#ffffff', color: '#000000' } : undefined}
                >
                  {p.buttonText}
                </a>
                
                <div className="text-xs font-semibold uppercase tracking-widest mb-6 px-3 py-1.5 rounded-md inline-block" style={{ color: p.accentColor, background: `${p.accentColor}18`, border: `1px solid ${p.accentColor}30` }}>
                  {p.checkCount}
                </div>
                <ul className="space-y-3">
                  {p.features.map((f, j) => (
                    <li key={j} className={`flex items-center text-sm ${f.included ? 'text-neutral-300' : 'text-neutral-600'}`}>
                      {f.included
                        ? <CheckCircle2 className="w-4 h-4 mr-3 shrink-0" style={{ color: p.accentColor }} />
                        : <Minus className="w-4 h-4 mr-3 shrink-0 text-neutral-700" />
                      }
                      <span>{f.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const AccordionItem = ({ question, answer }: { question: string, answer: string, key?: any }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-white/10">
      <button onClick={() => setIsOpen(!isOpen)} className="w-full py-6 flex items-center justify-between text-left focus:outline-none group">
        <span className="text-lg font-medium text-white pr-8 group-hover:text-white transition-colors">{question}</span>
        <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-300 ${isOpen ? 'bg-white border-white text-black rotate-180' : 'border-white/10 text-neutral-400 group-hover:border-white/50 group-hover:text-white'}`}>
          {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </div>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }} 
            animate={{ height: 'auto', opacity: 1 }} 
            exit={{ height: 0, opacity: 0 }} 
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <p className="pb-6 text-neutral-400 leading-relaxed text-lg font-light">{answer}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const FAQ = ({ items }: { items?: { q: string; a: string }[] } = {}) => {
  const engines = joinNames(useLiveEngines());
  const defaultFaqs = [
    { q: "Who is Rain OS for?", a: "Anyone whose customers now ask AI before they search: writers and marketers, online sellers, developers, people shipping apps with AI builders, and local service businesses. You pick the lane that fits, and Rain OS weights its scoring for the way that kind of business gets found." },
    { q: "What is AI readability?", a: "How easily an AI can read, break up and use your page. Rain OS scores it at each analysis and shows what to change. It is the part of the work you control." },
    { q: "What is AEO?", a: "Answer Engine Optimization (AEO) is the wider name for getting your content into AI answers. Rain OS helps with the readability part and tracks what AI says about you over time. Those are separate jobs." },
    { q: "What is the difference between AI readability and citations, sentiment and share of voice?", a: "AI readability is an analysis. It scores how easily AI can read your content and shows what to change. Citations, share of voice and sentiment are monitoring. They record what AI tools actually did when asked your questions: whether they linked to your pages, how often they named you against competitors, and how they described you. A good readability score does not guarantee any of those." },
    { q: "Can I use Rain OS just for monitoring?", a: "Yes. Monitoring works on its own, so local businesses and others who only want to follow what AI says about them can use it without running any readability analyses. Analyses are for finding what to change in your content, and you can use either or both." },
    { q: "Does a higher score guarantee citations?", a: "No. The score measures how readable your page is. Whether an AI names or cites you depends on the question and on what else is online, and nobody can guarantee either." },
    { q: "What is a citation?", a: "A citation is when an AI answer names your website or links to one of its pages as a source for what it says. Rain OS tracks citations over time. It cannot guarantee them." },
    { q: "What's the difference between a mention and a citation?", a: "A mention is when an AI names your business in an answer without linking to one of your pages. A citation is when it links to a page on your site as a source for what it says. Being mentioned can come before a citation, so Rain OS tracks both, and the checks are snapshots of what each AI said at that time." },
    { q: "What does Rain OS analyse, and what does it monitor?", a: "Analysis checks your content: how readable it is for AI, with the fixes to make it easier to read. Monitoring follows what AI tools do over time: whether they cite your pages (Is AI Citing Me?), how often they name you against competitors (Who AI Recommends), and how they describe you (How AI Describes Me)." },
    { q: "What does each pillar measure?", a: "Structure: whether an AI can read and understand your page. Digital Authority: whether an AI can trust the page and trace its claims. Conversion Readiness: whether the next step for a visitor is clear. Easy to Quote: whether an AI can pull a single answer out of your page and quote it. Product Discoverability (online sellers): whether AI can find and compare your products. Local Presence (local businesses): whether AI can confidently recommend your business for a nearby search." },
    { q: "How is the score calculated?", a: "Each analysis is scored across four core pillars: Structure, Digital Authority, Conversion Readiness and Easy to Quote. Online Sellers add Product Discoverability and Local Businesses add Local Presence. Each lane weights these pillars differently, so the score reflects what matters for your kind of business. The result is one score from 0 to 100 with a breakdown for every pillar." },
    { q: "Which AI tools do you check?", a: `The Rain Score measures structural signals that AI tools commonly rely on, such as clear headings, structured page details, an AI-friendly files list, whether AI can access the page and answer-ready content, so it applies to ChatGPT, Gemini, Perplexity and others. Live checks of AI answers, weekly tracking, Who AI Recommends and How AI Describes Me run on ${engines}, from the US state or country you choose.` },
    { q: "Why not just ask an AI myself?", a: "You can, and for a quick look it's worth doing. But what you see is shaped by your own account, search history and location, so it may not match what a customer sees. The app also shows only a few links, not the full list of sources it used or where you rank among them. Rain OS asks the same question across the AI engines it checks, with live search results, without your personal history, and shows every source it linked to, in order, with your position. It saves each result so you can see changes over time, can re-check your key questions weekly, and tells you what to fix when you're not cited. Results can still vary between runs, because AI answers do."},
    { q: "How does weekly tracking work?", a: "On Pro and Business, choose Track weekly on any Is AI Citing Me? result. Rain OS re-runs that question every week, keeps the history, and emails you when any AI tool starts or stops linking to your site. Pro tracks up to 10 questions and Business up to 30. Scheduled checks don't use your monthly analyses." },
    { q: "Can Rain OS fix my content, or just analyze it?", a: "Both. Every result comes with prioritized recommendations in plain language and in technical terms. You can rewrite content for AI in one click, generate titles and meta descriptions, copy a fix prompt tailored to Bolt, Lovable, Cursor and other builders, or have Rain OS open a pull request with the fixes on your GitHub repository." },
    { q: "What counts toward my monthly allowance?", a: "Readability analyses (a writing check, web page scan, GitHub check or AI rewrite) and monitoring checks (AI citation checks, Who AI Recommends and How AI Describes Me) each count one. Free includes 5 to start, Pro includes 200 a month and Business includes 500 a month. Scheduled weekly checks don't use your monthly allowance." },
    { q: "Do you guarantee that AI will cite me?", a: "No, and anyone who does is guessing. AI answers change with the question, the model and the day. What we guarantee is that every check is real, every score is explained, and you can see exactly what to improve." },
    { q: "Is my data secure?", a: "Your API key is encrypted at rest with AES-256, payments are handled by Stripe, and GitHub access uses OAuth, so we never see your password. Content you analyze is sent to the AI providers that run the analysis, and saved to your account so you can see your history." },
  ];
  const faqs = items ?? defaultFaqs;

  return (
    <section className="py-24 relative z-10">
      <div className="max-w-3xl mx-auto px-6">
        <h2 className="text-3xl md:text-5xl font-semibold text-white mb-12 text-center">Analysis or monitoring?</h2>
        <div className="space-y-2">
          {faqs.map((faq, i) => <AccordionItem key={i} question={faq.q} answer={faq.a} />)}
        </div>
      </div>
    </section>
  );
};

export const CTA = () => {
  return (
    <section className="py-24 relative z-10">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="relative bg-gradient-to-r from-neutral-700/40 to-midnight border border-white/20 rounded-3xl p-8 md:p-16 text-center overflow-hidden">
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-20 h-20 bg-white/10 rounded-2xl border border-white/10 flex items-center justify-center mb-8">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-4xl md:text-5xl font-semibold text-white mb-6 leading-[1.05]">
              Ready to <span className="text-transparent bg-clip-text bg-gradient-to-r from-neutral-100 via-white/40 to-white/20">grow</span> your reach?
            </h2>
            <p className="text-lg text-neutral-400 max-w-2xl mx-auto mb-10">
              Start optimizing for the future of search today. Join thousands of creators ensuring their content survives the AI shift.
            </p>
            <a href="/login" className="text-black px-8 py-4 rounded-xl font-medium transition-all hover:scale-105" style={{ background: 'var(--cyan)' }}>
              Get Started for Free
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export const ThreeModesSection = ({ onGetStarted }: { onGetStarted?: () => void }) => {
  const modes = [
    {
      Icon: FileText,
      accent: '#e5e5e5',
      bg: 'rgba(255,255,255,0.08)',
      border: 'rgba(255,255,255,0.2)',
      glow: 'rgba(255,255,255,0.12)',
      tag: 'Most popular',
      tagColor: 'text-white bg-white/[0.03] border-white/10',
      title: 'Content Analysis',
      description: 'Paste any content — a blog post, product page, or landing copy — and get a full Rain Score with actionable recommendations in seconds.',
      availability: ['Web App'],
      availColor: 'text-white',
      detail: 'The fastest way to go from draft to AI-optimized. Works on any text, any format.',
    },
    {
      Icon: Globe,
      accent: '#e5e5e5',
      bg: 'rgba(255,255,255,0.08)',
      border: 'rgba(255,255,255,0.2)',
      glow: 'rgba(255,255,255,0.12)',
      tag: 'Technical signals',
      tagColor: 'text-white bg-white/[0.03] border-white/10',
      title: 'URL Scanner',
      description: 'Enter any live URL. We fetch the page, parse the HTML, and surface every technical AEO signal: schema markup, llms.txt, JS rendering risk, open graph, and more.',
      availability: ['Web App'],
      availColor: 'text-white',
      detail: 'Spot what\'s invisible in the rendered page — because AI crawlers see the raw HTML, not what your browser shows.',
    },
    {
      Icon: GitBranch,
      accent: '#e5e5e5',
      bg: 'rgba(255,255,255,0.08)',
      border: 'rgba(255,255,255,0.2)',
      glow: 'rgba(255,255,255,0.12)',
      tag: 'For vibe coders',
      tagColor: 'text-white bg-white/[0.03] border-white/10',
      title: 'Repo Analysis',
      description: 'Built with Bolt, Lovable, Cursor, or v0? Connect your GitHub repo and we scan the actual source files — README, package.json, llms.txt, robots.txt, index.html — not just the rendered output.',
      availability: ['Web App only'],
      availColor: 'text-white',
      availIcon: Lock,
      detail: 'The only analysis mode that reads your site the way it was built — at the source level. Catches gaps that URL scanning can\'t see.',
    },
  ];

  return (
    <section className="py-24 px-6 relative z-10 border-t border-white/[0.06]">
      <div className="max-w-[1440px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500 mb-3 block">Three ways to analyze</span>
          <h2 className="text-3xl md:text-5xl font-semibold text-white mb-4" style={{ letterSpacing: '-0.03em' }}>
            One platform.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white/40 to-white/20">
              Three analysis modes.
            </span>
          </h2>
          <p className="text-neutral-400 max-w-2xl mx-auto text-lg leading-relaxed">
            Whatever you built and wherever it lives — rain OS has the right tool. Each mode surfaces different signals, so use all three for complete coverage.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {modes.map((m, i) => (
            <motion.div
              key={m.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="relative rounded-2xl p-6 flex flex-col gap-4 group hover:scale-[1.015] transition-transform duration-300"
              style={{
                background: m.bg,
                border: `1px solid ${m.border}`,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: `${m.accent}18`, border: `1px solid ${m.accent}30` }}>
                  <m.Icon className="w-5 h-5" style={{ color: m.accent }} />
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${m.tagColor}`}>
                  {m.tag}
                </span>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-2">{m.title}</h3>
                <p className="text-sm text-neutral-400 leading-relaxed">{m.description}</p>
              </div>

              <p className="text-xs text-neutral-600 leading-relaxed italic">{m.detail}</p>

              <div className="mt-auto pt-4 border-t border-white/[0.06]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-600 block mb-2">Available on</span>
                <div className="flex flex-wrap gap-2">
                  {m.availability.map((a) => (
                    <span key={a} className={`text-xs font-semibold px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/10 ${m.availColor}`}>
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {onGetStarted && (
          <div className="mt-12 text-center">
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl text-black text-sm font-bold transition-all hover:scale-105 active:scale-95"
              style={{ background: 'var(--cyan)' }}
            >
              Try all three free
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export const AIRewriteTools = () => {
  return (
    <section className="py-20 relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Built-in tools</span>
          <h2 className="text-3xl md:text-5xl font-semibold text-white mb-4">Fix it without leaving the dashboard</h2>
          <p className="text-neutral-400 max-w-2xl mx-auto">Don&apos;t just see the problem. rain OS gives you one-click AI tools to rewrite, improve, and optimize the exact issues your score flags.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { color: 'text-white', border: 'hover:border-white/10', bg: 'bg-white/[0.03]', title: 'Suggest Titles', body: 'Generate AI-optimized headlines that match how people phrase questions to ChatGPT and Perplexity.' },
            { color: 'text-white', border: 'hover:border-white/10', bg: 'bg-white/[0.03]', title: 'Meta Description', body: 'Auto-generate a meta description structured for AI snippet extraction, not just keyword stuffing.' },
            { color: 'text-white', border: 'hover:border-white/10', bg: 'bg-white/[0.03]', title: 'Summarize for AI', body: 'Condense your page into a tight, citable paragraph that AI engines can lift directly as an answer.' },
            { color: 'text-white', border: 'hover:border-white/10', bg: 'bg-white/[0.03]', title: 'Rewrite Sentences', body: 'Flag vague, fluffy sentences and replace them with specific, machine-extractable facts in one click.' },
          ].map((t, i) => (
            <motion.div key={t.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.1 }}
              className={`${t.bg} border border-white/10 ${t.border} rounded-2xl p-6 transition-all duration-300`}>
              <h3 className={`text-base font-bold ${t.color} mb-3`}>{t.title}</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">{t.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const VibeFAQ = () => {
  const faqs = [
    { q: "My Bolt / Lovable / Cursor site looks great — why is my AI readability score low?", a: "Because AI crawlers don't see what your browser renders. They read the raw HTML. If your content is injected by JavaScript at runtime, AI engines see an empty page. Rain OS flags this and tells you exactly what's missing from the source." },
    { q: "What is the difference between scanning a URL and scanning my repo?", a: "A URL scan fetches the live rendered HTML and checks technical signals like schema, llms.txt, and open graph. A repo scan reads your actual source files — README, package.json, index.html, robots.txt — and finds issues invisible in the rendered output. For vibe-coded sites, repo analysis almost always finds more." },
    { q: "What is llms.txt and do I actually need it?", a: "llms.txt is a simple text file (like robots.txt, but for AI crawlers) that tells AI models which parts of your site to read and which to ignore. Without it, AI engines guess. Most vibe-coded sites don't have one. Rain OS flags it as a high-priority fix if it's missing." },
    { q: "Why can't AI cite my site even though it loads fine in the browser?", a: "AI engines crawl your site statically — they don't execute JavaScript. If your content only exists after JS runs (which is the default for most React, Vue, and Svelte apps), AI sees nothing to quote. This is the single biggest AEO gap for vibe-coded sites, and Rain OS's repo analysis catches it every time." },
    { q: "Will Rain OS work for Next.js, Astro, SvelteKit, or other JS frameworks?", a: "Yes. Repo analysis works at the source level regardless of framework. URL scanning works best with server-rendered output (Next.js SSR, Astro static). For client-side-only apps (Vite SPA, CRA), repo analysis is more accurate than URL scanning." },
    { q: "Do I need to know how to code to fix the issues Rain OS finds?", a: "No. Every recommendation includes a plain-English explanation of what to fix and why it matters. For most issues — missing meta tags, llms.txt, schema markup — you can paste the recommendation straight into Cursor, Bolt, or Lovable and have it fixed in minutes." },
    { q: "How does the Rain Score work?", a: "Every analysis returns a weighted score from 0–100 built from four core pillars: Structure, Digital Authority, Conversion Readiness and Easy to Quote. Online Sellers add Product Discoverability and Local Businesses add Local Presence. The exact weighting depends on your lane. Each pillar breaks down into specific sub-signals so you know exactly where you're losing points." },
    { q: "Can I scan private GitHub repos?", a: "Yes. The GitHub OAuth connection works with both public and private repos you own or have access to. Your code is never stored — Rain OS reads the relevant files, scores them, and discards the content." },
    { q: "How often should I re-scan after making changes?", a: "Re-scan after every significant content or structural update. Most users run a repo scan when they ship a new feature or page, and a URL scan before and after major copy revisions. The Score History tab tracks every run so you can see exactly what moved the needle." },
    { q: "Who is Rain OS for?", a: "Primarily vibe coders (Bolt, Lovable, Cursor, v0, Replit users), developers shipping fast with AI tools, and content writers who want their work cited by AI engines. It's also powerful for SEO professionals who want to stay ahead of the shift from keyword rankings to AI citations." },
  ];

  return (
    <section className="py-24 relative z-10">
      <div className="max-w-3xl mx-auto px-6">
        <div className="text-center mb-12">
          <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Got questions?</span>
          <h2 className="text-3xl md:text-5xl font-semibold text-white mb-4">Frequently Asked Questions</h2>
          <p className="text-neutral-400 max-w-xl mx-auto">Common questions from developers and vibe coders getting their sites AI-ready.</p>
        </div>
        <div className="space-y-2">
          {faqs.map((faq, i) => <AccordionItem key={i} question={faq.q} answer={faq.a} />)}
        </div>
      </div>
    </section>
  );
};

export const VibeCoderBand = ({ onGetStarted }: { onGetStarted?: () => void }) => {
  const platforms = ['Bolt', 'Lovable', 'Cursor', 'v0', 'Replit', 'Windsurf'];
  return (
    <section className="py-20 relative z-10 border-y border-white/[0.06]">
      <div className="max-w-5xl mx-auto px-6 flex flex-col items-center text-center gap-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5">
          <GitBranch className="w-3.5 h-3.5 text-white" />
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-white">For vibe coders</span>
        </div>

        <h2 className="text-3xl md:text-5xl font-semibold text-white leading-tight max-w-2xl" style={{ letterSpacing: '-0.03em' }}>
          Your AI built the site.{' '}
          <span className="text-white">Now scan the repo.</span>
        </h2>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {platforms.map((p) => (
            <span
              key={p}
              className="px-4 py-1.5 rounded-full text-sm font-medium text-neutral-300 bg-white/[0.04] border border-white/10 tracking-wide"
            >
              {p}
            </span>
          ))}
        </div>

        <div className="max-w-2xl space-y-3">
          <p className="text-base text-neutral-300 leading-relaxed">
            AI-generated sites have a blind spot: the rendered page looks fine, but the source is missing the signals that AI search engines actually look for — no llms.txt, no schema, JS-rendered content that crawlers can't parse.
          </p>
          <p className="text-sm text-neutral-500 leading-relaxed">
            Connect your GitHub repo and rain OS reads your actual source files — README, package.json, robots.txt, index.html — and gives you a full AEO score at the code level. No URL parsing. No guessing. The real thing.
          </p>
        </div>

        {onGetStarted && (
          <button
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-white/[0.03] border border-white/10 text-white text-sm font-semibold hover:bg-white/[0.05] hover:border-white/10 transition-all"
          >
            <GitBranch className="w-4 h-4" />
            Connect your repo — it's free
          </button>
        )}
      </div>
    </section>
  );
};
