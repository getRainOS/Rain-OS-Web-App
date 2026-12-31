import { LaneProgressSection } from '../components/marketing/LaneSections';
import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  MapPin, Search, PhoneCall, Star, BrainCircuit, ShieldCheck, MousePointerClick,
  ArrowRight, CheckCircle2, AlertTriangle, Sparkles, Globe, MessageSquare,
  TrendingUp, Users, Bot, Wrench, Scissors, UtensilsCrossed, Stethoscope, Building2
} from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';

import SiteFooter from '@/components/marketing/SiteFooter';
import { FAQ } from '@/components/marketing/MarketingComponents';
// Cycles the kind of business in the hero question, one line at a time.
const HERO_BUSINESSES = ['plumber', 'dentist', 'electrician', 'hair salon', 'bakery', 'florist', 'mechanic', 'vet', 'locksmith'];
function BusinessCycle() {
  const reduce = useReducedMotion();
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setI(n => (n + 1) % HERO_BUSINESSES.length), 2400);
    return () => clearInterval(t);
  }, [reduce]);
  return (
    <span
      className="block whitespace-nowrap text-neutral-500 font-semibold leading-[1.25] tracking-[-0.045em] my-2"
      style={{ fontSize: 'clamp(26px, 3.5vw, 48px)' }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={i}
          className="inline-block"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35 }}
        >
          {`"who's the best ${HERO_BUSINESSES[i]} near me?"`}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const LOCAL_FAQS = [
  { q: "Do I need to be technical to use Rain OS?", a: "No. You paste your web address and get a list of fixes in plain English. You can make them yourself in Squarespace, Wix or WordPress, or send them to whoever built your site." },
  { q: "Can I check AI answers for my area?", a: "Yes. You can ask the questions customers ask, such as \"best plumber in Denver\", and see which businesses AI names. On Pro and Business you can also ask from a chosen state or country." },
  { q: "Do I need a website?", a: "Yes. Rain OS checks your website, and AI reads your site as well as your listings. Make sure it states your services, area, hours and how to book." },
  { q: "Does Rain OS change my Google Business Profile?", a: "No. Rain OS never edits your listing or your website. It shows what to change, and you decide what to do." },
  { q: "How long does a check take?", a: "Usually under a minute for a page. Fixes are listed in order, so you can start with the one that matters most." },
  { q: "Will this get me named by AI?", a: "We can't promise that. What AI names depends on the question, your competitors, your reviews and how each AI works. Rain OS shows what is missing from your site and what AI says now, so you can improve your chances." },
  { q: "Can I use Rain OS only to monitor?", a: "Yes. Monitoring works on its own, so you can follow what AI says about your business without running an analysis first." },
  { q: "What does it cost?", a: "You can start free with 5 analyses, no credit card needed. Paid plans add more checks and monitoring; see the pricing page for details." },
]


const LOCAL_STEPS = [
  { icon: Search, title: 'We read your website', body: 'Enter your web address. Rain OS reads your site the way an AI tool does.', detail: 'Works with Squarespace, Wix, WordPress and more.' },
  { icon: BrainCircuit, title: 'You get a score and clear fixes', body: 'Five pillars, each with fixes written in plain English and the reason they matter.', detail: 'Start with the fix at the top of the list.' },
  { icon: TrendingUp, title: 'Fix it and check again', body: 'Make the changes, run the check again, and watch your score over time.', detail: 'Or send the list to your web designer.' },
];
function LocalSteps() {
  const reduce = useReducedMotion();
  const [active, setActive] = React.useState(0);
  React.useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setActive(a => (a + 1) % LOCAL_STEPS.length), 3200);
    return () => clearInterval(t);
  }, [reduce]);
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {LOCAL_STEPS.map((step, i) => {
        const on = i === active;
        return (
          <motion.button
            type="button"
            key={step.title}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
            className={`relative text-left rounded-3xl border p-8 overflow-hidden transition-all duration-500 ${on ? 'border-white/30 bg-white/[0.07] md:-translate-y-2 shadow-[0_30px_60px_-30px_rgba(255,255,255,0.25)]' : 'border-white/10 bg-white/[0.02]'}`}
          >
            <div className="flex items-center justify-between mb-8">
              <div className={`w-16 h-16 rounded-2xl border flex items-center justify-center transition-colors duration-500 ${on ? 'bg-white text-black border-white' : 'bg-white/[0.04] text-white border-white/15'}`}>
                <step.icon className="w-7 h-7" />
              </div>
              <span className={`text-6xl font-bold tracking-tight transition-colors duration-500 ${on ? 'text-white/25' : 'text-white/[0.06]'}`}>0{i + 1}</span>
            </div>
            <h3 className="text-2xl font-semibold text-white mb-3">{step.title}</h3>
            <p className="text-neutral-400 text-base md:text-lg leading-relaxed mb-6">{step.body}</p>
            <div className="flex items-center gap-2 text-sm text-neutral-300">
              <Sparkles className="w-4 h-4 shrink-0" />
              {step.detail}
            </div>
            <div className="absolute bottom-0 left-0 h-[3px] w-full bg-white/5">
              {on && !reduce && <motion.div key={active} className="h-full bg-white/70" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 3.2, ease: 'linear' }} />}
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}

export default function LocalBusinessPage({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-screen bg-black text-white">
      <MarketingNav onLoginClick={onBack} onGetStartedClick={onBack} />

      {/* Hero */}
      <section className="pt-36 pb-28 px-6 relative overflow-hidden">
        {/* Hero motif: a soft glow rising from the bottom, like a light on a map. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(70% 80% at 50% 100%, rgba(255,255,255,0.16), rgba(255,255,255,0.05) 50%, transparent 80%)' }}
        />
        <div className="relative max-w-5xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500 mb-5">For local businesses</p>
            <h1 className="text-4xl md:text-5xl font-semibold leading-[1.2] mb-8" style={{ letterSpacing: '-0.04em' }}>
              Someone asks AI<br />
              <BusinessCycle />
              <span className="block leading-[1.2]">Does it name you?</span>
            </h1>
            <p className="text-neutral-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed mb-10">
              More customers ask ChatGPT, Google, Perplexity and Claude who to call. Rain OS checks what they say about your business and tells you what to change, in plain English. No tech skills needed.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="/login" style={{ color: '#000' }} className="inline-flex items-center gap-2 bg-[#ffffff] hover:bg-neutral-200 rounded-md px-7 py-3.5 text-sm font-medium transition-colors">
                Check my business site free
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Team photo */}
      <section className="px-6 pt-6 pb-24">
        <div className="max-w-5xl mx-auto rounded-2xl border border-white/10 bg-white/[0.02] p-3 md:p-4">
          <img
            src="/images/local-business-team.webp"
            alt="A small team reviewing printed plans together around an office table"
            className="w-full block object-cover aspect-[16/9] rounded-xl"
            loading="lazy"
          />
        </div>
      </section>

      {/* The problem */}
      <section className="py-20 px-6 border-t border-white/[0.06]">
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-neutral-500 font-bold tracking-wider text-xs uppercase mb-3 block">The new reality</span>
            <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">People ask AI now, not just Google.</h2>
            <p className="text-neutral-400 max-w-2xl mx-auto text-lg leading-relaxed">
              Customers used to search Google and pick from a list. Now many ask an AI one question and get a short answer. If your business isn't in it, that customer may never see you.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Bot,
                color: 'text-white',
                bg: 'bg-white/[0.03]',
                border: 'border-white/10',
                title: 'AI names a few businesses',
                body: 'Ask "best hair salon in Denver" and AI names a few places, sometimes just one. If your website doesn\'t clearly say what you do and where, you make it harder to be one of them.',
              },
              {
                icon: PhoneCall,
                color: 'text-white',
                bg: 'bg-white/[0.03]',
                border: 'border-white/10',
                title: 'Your details have to match',
                body: 'AI tools can see both your website and your Google Business Profile. If your name, address or phone number differs between them, it\'s harder to tell which is right.',
              },
              {
                icon: AlertTriangle,
                color: 'text-white',
                bg: 'bg-white/[0.03]',
                border: 'border-white/10',
                title: 'Google ranking isn\'t enough',
                body: 'You can be on page one of Google and still be missing from AI answers. AI reads plain, clear pages. Keyword tricks don\'t help.',
              },
            ].map((card, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="border-t-2 border-white/30 pt-6">
                <card.icon className={`w-7 h-7 ${card.color} mb-4`} />
                <h3 className="text-lg font-bold text-white mb-3">{card.title}</h3>
                <p className="text-neutral-400 text-base md:text-lg leading-relaxed">{card.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* What we score */}
      <section className="py-20 px-6 border-t border-white/[0.06]">
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-neutral-500 font-bold tracking-wider text-xs uppercase mb-3 block">What we score</span>
            <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">Five things Rain OS checks for a local business</h2>
            <p className="text-neutral-400 max-w-2xl mx-auto">
              Four core pillars cover your website. The fifth, Local Presence, covers your Google listing, reviews and service area. All five count equally.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: BrainCircuit,
                color: 'text-white',
                bg: 'bg-white/[0.03]',
                border: 'border-white/10',
                weight: 'Core pillar',
                title: 'Structure',
                tagline: 'Can AI understand what you offer?',
                body: 'AI reads words, not pictures. If your services are only in images or vague ("we do it all!"), AI may miss them.',
                fixes: ['Name each service in plain words', 'List prices and the areas you serve'],
              },
              {
                icon: ShieldCheck,
                color: 'text-white',
                bg: 'bg-white/[0.03]',
                border: 'border-white/10',
                weight: 'Core pillar',
                title: 'Digital Authority',
                tagline: 'Does AI trust your business?',
                body: 'Same name, address and phone everywhere, plus real reviews. That is how AI knows you are real.',
                fixes: ['Match your details on your site and Google', 'Show reviews, licences and years in business'],
              },
              {
                icon: MousePointerClick,
                color: 'text-white',
                bg: 'bg-white/[0.03]',
                border: 'border-white/10',
                weight: 'Core pillar',
                title: 'Conversion Readiness',
                tagline: 'When a visitor arrives, do they call?',
                body: 'Someone found you through AI. Can they call or book in five seconds?',
                fixes: ['Phone number at the top of every page', 'One clear button: "Book now" or "Get a quote"'],
              },
              {
                icon: MessageSquare,
                color: 'text-white',
                bg: 'bg-white/[0.03]',
                border: 'border-white/10',
                weight: 'Core pillar',
                title: 'Easy to Quote',
                tagline: 'Can AI lift a clear answer from your page?',
                body: 'AI answers with short passages. Answer the questions customers ask, in plain sentences.',
                fixes: ['Add a short FAQ', 'One idea per paragraph'],
              },
              {
                icon: MapPin,
                color: 'text-white',
                bg: 'bg-white/[0.03]',
                border: 'border-white/10',
                weight: 'Local businesses',
                title: 'Local Presence',
                tagline: 'Do your listing, reviews and area line up?',
                body: 'Your Google listing, reviews and service area help AI pick which nearby businesses to name.',
                fixes: ['Keep your Google profile complete', 'Ask happy customers for reviews'],
              },
            ].map((pillar, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                whileHover={{ y: -4 }}
                className={`group relative overflow-hidden rounded-3xl p-7 border ${pillar.border} bg-gradient-to-b from-white/[0.06] to-white/[0.01] hover:border-white/25 transition-colors`}>
                <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-20 h-40 w-40 rounded-full bg-white/10 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="flex items-start justify-between mb-5">
                  <div className={`w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center`}>
                    <pillar.icon className={`w-5 h-5 ${pillar.color}`} />
                  </div>
                  <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/5 border border-white/10 ${pillar.color}`}>{pillar.weight}</span>
                </div>
                <h3 className={`text-xl font-bold ${pillar.color} mb-1`}>{pillar.title}</h3>
                <p className="text-neutral-500 text-xs font-medium italic mb-4">{pillar.tagline}</p>
                <p className="text-neutral-300 text-base leading-relaxed mb-5">{pillar.body}</p>
                <div className="space-y-2">
                  {pillar.fixes.map((fix, j) => (
                    <div key={j} className="flex items-start gap-2 text-sm text-neutral-300">
                      <CheckCircle2 className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${pillar.color}`} />
                      {fix}
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Google */}
      <section className="py-20 px-6 border-t border-white/[0.06]">
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-neutral-500 font-bold tracking-wider text-xs uppercase mb-3 block">Your Google listing</span>
            <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">Your listing and your website should agree</h2>
            <p className="text-neutral-400 max-w-2xl mx-auto leading-relaxed">
              When AI answers a local question it can draw on your Google listing and your website. If they tell the same story, AI has less reason to doubt you.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Globe,
                color: 'text-white',
                border: 'border-white/10',
                bg: 'rgba(255,255,255,0.03)',
                title: 'Your Google Business Profile',
                body: 'Your listing is often the first thing people see. Visitors who click through should find what the listing promises.',
                insight: 'Rain OS checks that the name, address and phone on your website agree.',
              },
              {
                icon: Bot,
                color: 'text-white',
                border: 'border-white/10',
                bg: 'rgba(255,255,255,0.03)',
                title: 'Accurate details help',
                body: 'When your hours, prices and phone number are right and easy to find, AI has clear facts to give customers.',
                insight: 'Keep the same details on your website and your listing.',
              },
              {
                icon: MessageSquare,
                color: 'text-white',
                border: 'border-white/10',
                bg: 'rgba(255,255,255,0.03)',
                title: 'AI chat answers',
                body: 'When someone asks Perplexity or ChatGPT for the best service in your city, the answer comes from pages AI can read. A clear site gives you a chance to be named.',
                insight: 'Rain OS shows whether AI names you for the questions customers ask.',
              },
            ].map((card, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className={`rounded-2xl p-7 border ${card.border}`} style={{ background: card.bg }}>
                <div className="flex items-center gap-3 mb-4">
                  <card.icon className={`w-5 h-5 ${card.color}`} />
                  <h3 className="text-base font-bold text-white">{card.title}</h3>
                </div>
                <p className="text-neutral-400 text-sm leading-relaxed mb-4">{card.body}</p>
                <div className={`flex items-start gap-2 rounded-lg p-3 bg-white/[0.03] border border-white/[0.07] text-xs text-neutral-300`}>
                  <Sparkles className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${card.color}`} />
                  <span className="leading-relaxed">{card.insight}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-6 border-t border-white/[0.06]">
        <div className="max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-neutral-500 font-bold tracking-wider text-xs uppercase mb-3 block">How Rain OS works for local businesses</span>
            <h2 className="text-3xl md:text-5xl font-semibold text-white mb-4">Three steps to check and improve your site</h2>
            <p className="text-neutral-400 text-lg max-w-2xl mx-auto">No tech skills needed. If you can paste a link, you can do this.</p>
          </motion.div>
          <LocalSteps />
        </div>
      </section>

      <LaneProgressSection />
      {/* What Rain OS shows you */}
      <section className="py-20 px-6 border-t border-white/[0.06]">
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
            <span className="text-neutral-500 font-bold tracking-wider text-xs uppercase mb-3 block">What you can see</span>
            <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">Questions you have, and where Rain OS answers them</h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              ['Does AI mention my business?', 'Check the questions customers ask and see whether ChatGPT, Google, Perplexity and Claude name you.'],
              ['Why does a competitor get picked?', 'Your score shows what your page is missing, with the fix for each gap.'],
              ['Does AI link to my website?', 'Is AI Citing Me? shows the sites AI used for a question, and whether yours is one.'],
              ['Do my details match?', 'Rain OS checks that the name, address and phone on your website agree.'],
              ['What do customers in my area see?', 'Ask from the state or country you serve and see the answer they get.'],
              ['Why do visitors leave without calling?', 'Conversion Readiness points out missing phone numbers, buttons and hours.'],
            ].map(([q, a], i) => (
              <motion.div key={q} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <h3 className="text-lg font-semibold text-white mb-2">{q}</h3>
                <p className="text-base text-neutral-400 leading-relaxed">{a}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Business types */}
      <section className="py-20 px-6 border-t border-white/[0.06]">
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
            <span className="text-neutral-500 font-bold tracking-wider text-xs uppercase mb-3 block">Who this is for</span>
            <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">Built for local businesses of every size</h2>
            <p className="text-neutral-400 max-w-xl mx-auto">If customers search for your service in your area, this is for you.</p>
          </motion.div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {[
              { icon: Wrench, label: 'Plumbers & HVAC', color: 'text-white' },
              { icon: Scissors, label: 'Salons & Spas', color: 'text-white' },
              { icon: UtensilsCrossed, label: 'Restaurants & Cafes', color: 'text-white' },
              { icon: Stethoscope, label: 'Dentists & Clinics', color: 'text-white' },
              { icon: Building2, label: 'Real Estate & Law', color: 'text-white' },
              { icon: Users, label: 'Any Local Service', color: 'text-neutral-400' },
            ].map((type, i) => (
              <motion.div key={i} initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                className="flex flex-col items-center text-center gap-3 bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 hover:border-white/15 transition-all">
                <type.icon className={`w-6 h-6 ${type.color}`} />
                <span className="text-xs text-neutral-400 font-medium leading-tight">{type.label}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <FAQ items={LOCAL_FAQS} title="Questions local businesses ask" />
      {/* CTA */}
      <section className="py-24 px-6 border-t border-white/[0.06] relative overflow-hidden">
        <div className="max-w-2xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <MapPin className="w-10 h-10 text-[#bdbdbd] mx-auto mb-6" />
            <h2 className="text-3xl md:text-4xl font-semibold text-white mb-5">
              Find out what AI says about your business
            </h2>
            <p className="text-neutral-400 text-lg mb-8 leading-relaxed">
              Sign up, pick Local Businesses and check your homepage. It takes a few minutes, and Rain OS shows what to fix first.
            </p>
            <a href="/login" style={{ color: '#000' }} className="inline-flex items-center gap-2 bg-[#ffffff] hover:bg-neutral-200 rounded-md px-8 py-4 text-base font-medium transition-colors">
              Check my business free
              <ArrowRight className="w-5 h-5" />
            </a>
            <p className="text-neutral-600 text-xs mt-4">Free plan includes 5 analyses in total. No credit card required.</p>
          </motion.div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
