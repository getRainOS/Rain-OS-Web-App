import ShopDemo from '../components/marketing/ShopDemo';
import { LaneProgressSection } from '../components/marketing/LaneSections';
import { ShareCard, SHARE_LANES } from '../components/marketing/ToolVisuals';
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight, CheckCircle, ShoppingCart, Tag, Star, Package,
  BarChart3, Zap, Globe, Search, TrendingUp, Shield, Target,
  AlertTriangle, CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MarketingNav from '@/components/marketing/MarketingNav';

import SiteFooter from '@/components/marketing/SiteFooter';
import { FAQ } from '@/components/marketing/MarketingComponents';
const pdSignals = [
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.2)',
    Icon: Tag,
    name: 'Clear pricing',
    desc: 'An exact price with currency, plus any sale price or shipping cost. AI can only quote a price it can find.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.2)',
    Icon: Package,
    name: 'Every variant listed',
    desc: 'Each size, colour and option named, with its own price and stock. AI cannot guess what is not written.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.2)',
    Icon: Globe,
    name: 'Stock and delivery',
    desc: 'Whether it is in stock, how fast it ships and where it delivers, stated plainly.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.2)',
    Icon: Shield,
    name: 'Who is selling',
    desc: 'Your store name, contact details, shipping and returns, so AI knows who stands behind the product.',
  },
  {
    color: '#e5e5e5',
    bg: 'rgba(255,255,255,0.1)',
    border: 'rgba(255,255,255,0.2)',
    Icon: BarChart3,
    name: 'How it compares',
    desc: 'How your product differs from one or two alternatives, and who it suits best.',
  },
];

const problems = [
  {
    label: 'The problem',
    body: 'When a shopper asks an AI which product to buy, it recommends the ones it can read. Vague prices and missing variants give it less to work with.',
    dim: true,
  },
  {
    label: 'What\'s changed',
    body: 'ChatGPT, Perplexity and Gemini now recommend products directly in their answers. Complete, clear product facts give AI more to work with.',
    highlight: true,
  },
  {
    label: 'The Rain OS approach',
    body: 'Paste your product page. Rain OS scores it on the five signals AI shopping assistants check, and shows the fix for each gap.',
    dim: false,
  },
];

const steps = [
  { num: '01', title: 'Paste your product page', desc: 'Drop in your product description, page copy, or any product-focused content.' },
  { num: '02', title: 'Get your Product Discoverability Score', desc: 'See how AI shopping assistants read your product, and what is missing.' },
  { num: '03', title: 'Fix the gaps and re-score', desc: 'Apply the fixes and run the check again to see what changed.' },
];

const comparisons = [
  { signal: 'Price stated clearly in the copy', standard: false, rain: true },
  { signal: 'Every variant described in the copy', standard: false, rain: true },
  { signal: 'Stock and delivery stated in the copy', standard: false, rain: true },
  { signal: 'Merchant identity clarity', standard: false, rain: true },
  { signal: 'Comparison with alternatives', standard: false, rain: true },
  { signal: 'Product structured data (price, availability, SKU)', standard: true, rain: true },
  { signal: 'AI Readability scoring', standard: false, rain: true },
  { signal: 'Author, date and source signals', standard: true, rain: true },
  { signal: 'Conversion Readiness scoring', standard: false, rain: true },
  { signal: 'Easy to Quote scoring', standard: false, rain: true },
  { signal: 'Title, meta description and canonical checks', standard: true, rain: true },
];

const SELLER_FAQS = [
  { q: "Should I also send a product feed?", a: "Yes. Shopping assistants read product feeds as well as pages. OpenAI says ChatGPT uses structured product data such as price and availability, and Shopify stores are connected through Shopify Catalog. Other stores can apply for a ChatGPT merchant feed and use Google Merchant Center. Keep the feed and the page saying the same thing." },
  { q: "Do I need to change my store platform?", a: "No. Rain OS reads your product page the way a shopping assistant would, so it works with any store that publishes the page. Paste the copy or enter the page address." },
  { q: "What is the product facts sheet?", a: "A short form with your product's identity, price, specs, fit, buying terms and reviews. Filling it in gives AI exact facts to quote. You find it in the app under Product facts." },
  { q: "Does Rain OS track whether AI recommends my products?", a: "Yes. Citation Monitor checks whether AI answers link to your pages. Share of Voice and How AI describes you show how often AI names your brand and how it describes it. Those two are on the Business plan." },
  { q: "Will a higher score guarantee that AI recommends my product?", a: "No. The score measures how clear your product page is. What AI recommends also depends on the question, the competitors and the model, and no tool can guarantee it." },
]


export default function ProductSellers() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col min-h-screen relative z-10 selection:bg-white/[0.08]">
      <MarketingNav onGetStartedClick={() => navigate('/login')} onLoginClick={() => navigate('/login?mode=login')} />

      <main className="flex-grow">
        <section className="pt-44 pb-28 relative z-10 px-6 overflow-hidden">
          {/* Soft light from the top centre, filling the hero down to the section divider. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: 'radial-gradient(85% 100% at 50% 0%, rgba(255,255,255,0.52), rgba(255,255,255,0.22) 45%, rgba(255,255,255,0.06) 100%)' }}
          />
          <div className="relative max-w-4xl mx-auto text-center space-y-8">
            <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500 mb-5">For online sellers</p>
              <h1
                className="text-4xl md:text-5xl font-semibold leading-[1.08] text-white mb-6"
                style={{ letterSpacing: '-0.04em' }}
              >
                Your products.{' '}
                <span
                  className="text-transparent bg-clip-text"
                  style={{ backgroundImage: 'linear-gradient(135deg, #e5e5e5, #e5e5e5)' }}
                >
                  Ready for AI shopping.
                </span>
              </h1>

              <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
                AI shopping assistants can only recommend products they can read. Rain OS checks your pricing, variants and availability, and shows what to fix.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="flex flex-wrap items-center justify-center gap-3"
            >
              {['Ecommerce Brands', 'DTC Companies', 'Product Marketers', 'Shopify Sellers'].map(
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
                onMouseEnter={(e) => (e.currentTarget.style.background = '#d4d4d4')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--cyan)')}
              >
                Score your product page free
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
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
                AI shopping is here. Many product pages aren't ready.
              </h2>
              <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
                When a shopper asks ChatGPT which product to buy, it relies on clear prices, variants and product data. Many product pages leave these out.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {problems.map((c, i) => (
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

        {/* Shopping demo */}
        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">See it in action</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">A shopper asks AI. Is your product in the answer?</h2>
              <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">Watch a product page go from missing details to clear facts AI can show.</p>
            </div>
            <ShopDemo />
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
              <span
                className="font-bold tracking-wider text-xs uppercase mb-3 block"
                style={{ color: '#e5e5e5' }}
              >
                Product Discoverability Module
              </span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">
                5 signals AI shopping assistants look for.
              </h2>
              <ul className="max-w-3xl space-y-3 text-lg md:text-xl text-neutral-400 leading-relaxed">
                {[
                  'Paste your product copy and we score it on the five signals below.',
                  'Together they form Product Discoverability, one of five equal pillars in a seller\'s Rain Score.',
                  'Scan a product page link and we also check its product data: price, availability, brand, SKU and image.',
                ].map(item => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-white" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            <ol className="border-t border-white/10">
              {pdSignals.map((p, i) => (
                <motion.li
                  key={p.name}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.06 }}
                  className="grid grid-cols-[2.5rem_1fr] md:grid-cols-[3.5rem_16rem_1fr] items-baseline gap-x-6 gap-y-2 border-b border-white/10 py-7"
                >
                  <span className="font-mono text-sm text-neutral-500">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="text-xl font-semibold text-white">{p.name}</h3>
                  <p className="col-start-2 md:col-start-auto text-base md:text-lg text-neutral-400 leading-relaxed">{p.desc}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* Product facts */}
        <section className="py-20 px-6 border-t border-white/[0.06] overflow-hidden">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Product facts sheet</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">Then fix the gaps in one sheet.</h2>
              <p className="text-lg md:text-xl text-neutral-400 leading-relaxed">
                The five signals are what Rain OS scores. The product facts sheet, in the app, is where you fix them: one form with the exact facts AI can quote.
              </p>
              <p className="mt-6 text-base md:text-lg text-neutral-300">Identity · Price · Specs · Fit and comparison · Buying · Reviews</p>
            </div>

            <div className="relative h-[380px]">
              <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.10), rgba(255,255,255,0) 70%)' }} />
              {[
                { title: 'Identity', rows: [['Product', 'EcoFlow Yoga Mat'], ['SKU', 'EF-MAT-01']], pos: 'top-0 left-0' },
                { title: 'Price', rows: [['Price', '89.00 USD'], ['Sale price', '79.00 USD']], pos: 'top-[118px] left-[9%]' },
                { title: 'Buying', rows: [['Shipping', 'Free over $50'], ['Returns', '30 days']], pos: 'top-[236px] left-[18%]' },
              ].map((panel, i) => (
                <motion.div
                  key={panel.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, delay: i * 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className={`absolute ${panel.pos} w-[82%] rounded-2xl border border-white/20 p-6`}
                  style={{
                    background: 'linear-gradient(135deg, #222 0%, #111 100%)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25), 0 30px 60px -20px rgba(0,0,0,0.85)',
                  }}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-lg font-semibold text-white">{panel.title}</span>
                    {i === 0 && <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-400">Example</span>}
                  </div>
                  <dl className="space-y-2">
                    {panel.rows.map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 text-base">
                        <dt className="text-neutral-400">{k}</dt>
                        <dd className="text-white">{v}</dd>
                      </div>
                    ))}
                  </dl>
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
              className="text-center mb-14"
            >
              <span className="font-bold tracking-wider text-xs uppercase mb-3 block text-white">Simple workflow</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white">Three steps to check and improve a product page</h2>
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
                  <h3 className="text-xl font-semibold text-white mb-2">{s.title}</h3>
                  <p className="text-base md:text-lg text-neutral-400 leading-relaxed">{s.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div className="text-center mb-10">
                <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">
                  What Rain OS checks
                </h2>
              </div>
              <div className="bg-surface/40 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-sm">
                <div className="grid grid-cols-3 border-b border-white/10 bg-white/5">
                  <div className="p-5 font-bold text-white text-sm">Signal</div>
                  <div className="p-5 font-bold text-neutral-400 text-center text-sm">Standard SEO</div>
                  <div className="p-5 font-bold text-center text-sm border-x border-white/5" style={{ color: '#e5e5e5', background: 'rgba(255,255,255,0.05)' }}>
                    Rain OS
                  </div>
                </div>
                {comparisons.map((f, i) => (
                  <div key={i} className="grid grid-cols-3 border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                    <div className="p-5 flex items-center text-neutral-300 text-sm">{f.signal}</div>
                    <div className="p-5 flex items-center justify-center">
                      {f.standard ? <span className="text-neutral-500">✓</span> : <span className="text-neutral-700">✕</span>}
                    </div>
                    <div className="p-5 flex items-center justify-center border-x border-white/5" style={{ background: 'rgba(255,255,255,0.03)' }}>
                      {f.rain ? <span className="font-bold" style={{ color: '#e5e5e5' }}>✓</span> : <span className="text-neutral-700">✕</span>}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Monitoring */}
        <section className="py-20 px-6 border-t border-white/[0.06]">
          <div className="max-w-5xl mx-auto">
            <div className="mb-12 max-w-2xl">
              <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">Monitoring</span>
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">See what AI says about your products.</h2>
              <p className="text-lg md:text-xl text-neutral-400 leading-relaxed">
                Once your pages are ready, check whether AI shopping answers link to them, how often they name your brand, and how they describe it.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10 border-y border-white/10">
              {[
                { Icon: Globe, title: 'Is AI citing me?', desc: 'See whether ChatGPT, Google AI Overviews, Perplexity and Claude link to your product pages for the questions shoppers ask.', plan: 'Paid plans' },
                { Icon: TrendingUp, title: 'Who AI recommends', desc: 'See how often AI names your brand next to your competitors, and the average position it appears in.', plan: 'Business plan' },
                { Icon: Search, title: 'How AI describes you', desc: 'See whether AI mentions your brand, the wording it uses, and whether the tone is positive or negative.', plan: 'Business plan' },
              ].map(({ Icon, title, desc, plan }) => (
                <div key={title} className="flex flex-col py-8 md:px-8 md:first:pl-0 md:last:pr-0">
                  <Icon className="mb-6 h-6 w-6 text-white" strokeWidth={1.5} />
                  <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
                  <p className="text-base leading-relaxed text-neutral-400 mb-6">{desc}</p>
                  <span className="mt-auto text-[12px] uppercase tracking-[0.12em] text-neutral-500">{plan}</span>
                </div>
              ))}
            </div>
            <div className="mt-14 max-w-3xl mx-auto">
              <ShareCard data={SHARE_LANES.find(d => d.laneName === 'Online sellers')!} />
            </div>
          </div>
        </section>

        <LaneProgressSection />
        <FAQ items={SELLER_FAQS} title="Questions sellers ask" />

        <section className="py-28 px-6 border-t border-white/[0.06] relative overflow-hidden">
          <div className="max-w-2xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">
                Ready to check your product pages?
              </h2>
              <p className="text-neutral-400 text-lg md:text-xl mb-8 leading-relaxed">
                Paste your product page and get a full Product Discoverability score. Free to start.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={() => navigate('/login')}
                  className="flex items-center gap-2 text-black rounded-xl px-8 py-4 text-sm font-bold transition-all hover:scale-105 active:scale-95 group"
                  style={{ background: 'var(--cyan)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#d4d4d4')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--cyan)')}
                >
                  Score your product page free
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
