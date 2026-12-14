import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import MarketingNav from '@/components/marketing/MarketingNav';
import SiteFooter from '@/components/marketing/SiteFooter';
import { TOOL_PAGES } from '@/content/toolPages';

// Public page for one tool, shown to logged-out visitors only. Signed-in
// visitors get the real tool at the same path. Copy lives in content/toolPages.ts.
export default function ToolPage({ slug }: { slug: string }) {
  const navigate = useNavigate();
  const tool = TOOL_PAGES[slug];

  if (!tool) {
    return null;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#000000', color: '#f1f5f9' }}>
      <MarketingNav />

      <div style={{ padding: '140px 24px 60px', maxWidth: '760px', margin: '0 auto' }}>
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-[18px] text-neutral-400 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft size={14} />
          Back to home
        </button>

        <span className="mb-4 block text-[18px] font-bold uppercase tracking-wider text-white">
          {tool.group} tools
        </span>
        <h1 className="mb-4 text-3xl font-bold leading-tight text-white md:text-4xl">{tool.title}</h1>
        <p className="mb-6 text-[18px] leading-relaxed text-neutral-400">{tool.intro}</p>
        {tool.plan && <p className="mb-2 text-[18px] text-neutral-500">{tool.plan}</p>}
      </div>

      <div className="mx-auto max-w-3xl space-y-16 px-6 pb-24">
        <section>
          <h2 className="mb-3 text-[18px] font-semibold text-white">What it does</h2>
          <ol className="space-y-3 leading-relaxed text-neutral-400">
            {tool.whatItDoes.map((step, i) => (
              <li key={i}>
                <span className="font-medium text-white">{i + 1}.</span> {step}
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="mb-3 text-[18px] font-semibold text-white">What you get</h2>
          <ul className="space-y-3 leading-relaxed text-neutral-400">
            {tool.youGet.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {tool.group === 'Analysis' && (
          <section>
            <h2 className="mb-3 text-[18px] font-semibold text-white">How the score works</h2>
            <p className="leading-relaxed text-neutral-400">
              Some items are checked by rule, and others are judged by AI. The method for each item is published on the{' '}
              <button onClick={() => navigate('/how-we-score')} className="underline hover:text-white">
                How we score
              </button>{' '}
              page.
            </p>
          </section>
        )}

        {tool.note && (
          <section>
            <h2 className="mb-3 text-[18px] font-semibold text-white">What we can and cannot promise</h2>
            <p className="leading-relaxed text-neutral-400">{tool.note} We cannot guarantee any result. The tool shows what the AI tools say, and you can check again over time.</p>
          </section>
        )}

        <div>
          <button
            onClick={() => navigate('/login')}
            className="h-11 rounded-md bg-white px-6 text-[18px] font-medium text-black transition-colors hover:bg-neutral-200"
          >
            Sign in to use {tool.label}
          </button>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
