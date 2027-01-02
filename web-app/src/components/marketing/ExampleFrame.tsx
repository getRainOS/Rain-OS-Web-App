import React from 'react';
import Logo from '@/components/Logo';

const MONO: React.CSSProperties = { fontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace" };

// Every sample on the marketing pages sits in this frame: the app's own window
// bar, the tool's name, and an "Example" label, so it reads as a product shot
// and nobody can take the numbers for a real customer's.
export default function ExampleFrame({ tool, flush = false, className = '', children }: { tool: string; flush?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={`overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0a] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ${className}`}>
      <div className="flex h-11 items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.02] px-4">
        <span className="flex min-w-0 items-center gap-2.5 text-[13px] text-neutral-300">
          <span className="shrink-0" aria-hidden="true"><Logo size={16} markOnly /></span>
          <span className="truncate">{tool}</span>
        </span>
        <span className="shrink-0 rounded border border-white/15 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] text-neutral-400" style={MONO}>Example</span>
      </div>
      <div className={flush ? '' : 'p-6 md:p-8'}>{children}</div>
    </div>
  );
}
