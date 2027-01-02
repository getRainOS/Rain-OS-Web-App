import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import TrackDemo from './TrackDemo';
import { CitationPanel, CITING_LANES, ShareCard, SHARE_LANES } from './ToolVisuals';

function Heading({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="text-center mb-12"
    >
      <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 mb-4 block">{eyebrow}</span>
      <h2 className="text-3xl md:text-4xl font-semibold text-white mb-3">{title}</h2>
      <p className="text-lg md:text-xl text-neutral-400 max-w-xl mx-auto leading-relaxed">{body}</p>
    </motion.div>
  );
}

// The homepage's animated pillar chart, for a lane page.
export function LaneProgressSection({ title = 'Watch your score move after each fix' }: { title?: string }) {
  return (
    <section className="py-24 px-6 border-t border-white/[0.06]">
      <div className="max-w-5xl mx-auto">
        <Heading eyebrow="Track progress" title={title} body="Every check adds a point to each pillar, so you can see what changed after a fix." />
        <TrackDemo showLaneOnly={false} />
      </div>
    </section>
  );
}

const TOOLS = {
  citation: {
    eyebrow: 'Is AI Citing Me?',
    title: 'See which AI tools cite your pages',
    body: 'Is AI Citing Me? checks whether AI links to your pages when people ask your questions, and which pages it uses.',
    href: '/citation-monitor',
    cta: 'About Is AI Citing Me?',
  },
  share: {
    eyebrow: 'Who AI Recommends',
    title: 'See how often AI names you, against competitors',
    body: 'Who AI Recommends checks how often each AI tool names your business compared with the competitors it names.',
    href: '/share-of-voice',
    cta: 'About Who AI Recommends',
  },
} as const;

// One AI-tracking tool, shown with the example for this lane.
export function LaneTrackingSection({ tool, laneName }: { tool: keyof typeof TOOLS; laneName: string }) {
  const t = TOOLS[tool];
  const citing = CITING_LANES.find(d => d.laneName === laneName);
  const share = SHARE_LANES.find(d => d.laneName === laneName);
  return (
    <section className="py-24 px-6 border-t border-white/[0.06]">
      <div className="max-w-3xl mx-auto">
        <Heading eyebrow={t.eyebrow} title={t.title} body={t.body} />
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
          {tool === 'citation' && citing ? <CitationPanel data={citing} /> : null}
          {tool === 'share' && share ? <ShareCard data={share} /> : null}
        </motion.div>
        <div className="mt-8 text-center">
          <Link to={t.href} className="text-sm font-medium text-neutral-400 hover:text-white transition-colors">{t.cta} →</Link>
        </div>
      </div>
    </section>
  );
}
