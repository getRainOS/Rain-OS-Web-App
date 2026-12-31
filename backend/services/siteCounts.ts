// services/siteCounts.ts — daily totals of public page visits, free checks and
// signups by source. No IP addresses, accounts or addresses checked: only
// "this many, from there, on this day". Counting never blocks a request.
import { pool } from './db';

export type CountKind = 'visit' | 'check' | 'signup';

// Anyone can call the visit counter, so stop adding new rows past this many a day.
const MAX_ROWS_PER_DAY = 3000;

export function cleanSource(v: unknown): string {
  return typeof v === 'string' && /^[a-z0-9.-]{1,40}$/i.test(v) ? v.toLowerCase() : 'direct';
}

export function countSite(kind: CountKind, label: string, source: string): void {
  pool.query(
    `INSERT INTO site_counts_daily (day, kind, label, source, total)
     SELECT CURRENT_DATE, $1::text, $2::text, $3::text, 1
     WHERE $1::text <> 'visit' OR (SELECT COUNT(*) FROM site_counts_daily WHERE day = CURRENT_DATE) < ${MAX_ROWS_PER_DAY}
     ON CONFLICT (day, kind, label, source) DO UPDATE SET total = site_counts_daily.total + 1`,
    [kind, label, source]
  ).catch(err => console.error('Counting a visit failed:', err?.message || err));
}

export interface TrafficRow { kind: string; label: string; source: string; total: number }

export async function trafficRows(days: number): Promise<TrafficRow[]> {
  const res = await pool.query(
    `SELECT kind, label, source, SUM(total)::int AS total FROM site_counts_daily
     WHERE day > CURRENT_DATE - $1::int GROUP BY kind, label, source`,
    [days]
  );
  return res.rows;
}

export function summarize(rows: TrafficRow[]) {
  const sources = new Map<string, { source: string; visits: number; checks: number; signups: number }>();
  const pages = new Map<string, number>();
  for (const r of rows) {
    const s = sources.get(r.source) || { source: r.source, visits: 0, checks: 0, signups: 0 };
    if (r.kind === 'visit') { s.visits += r.total; pages.set(r.label, (pages.get(r.label) || 0) + r.total); }
    if (r.kind === 'check') s.checks += r.total;
    if (r.kind === 'signup') s.signups += r.total;
    sources.set(r.source, s);
  }
  return {
    sources: [...sources.values()].sort((a, b) => b.signups - a.signups || b.checks - a.checks || b.visits - a.visits).slice(0, 50),
    pages: [...pages].map(([path, visits]) => ({ path, visits })).sort((a, b) => b.visits - a.visits).slice(0, 30),
  };
}
