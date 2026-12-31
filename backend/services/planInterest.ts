// services/planInterest.ts — people who asked for a paid plan before payments opened.
import { pool } from './db';

export const PAID_PLANS = ['pro', 'business'] as const;
export type PaidPlan = typeof PAID_PLANS[number];

// True when this is a new request, false when they had already asked.
export async function addInterest(userId: string, plan: PaidPlan): Promise<boolean> {
  const res = await pool.query('INSERT INTO plan_interest (user_id, plan) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, plan]);
  return (res.rowCount ?? 0) > 0;
}

export async function plansFor(userId: string): Promise<string[]> {
  const res = await pool.query('SELECT plan FROM plan_interest WHERE user_id = $1 ORDER BY created_at', [userId]);
  return res.rows.map(r => r.plan);
}

export async function waitlist(): Promise<{ email: string; plan: string; day: string; free_until: string | null }[]> {
  const res = await pool.query(
    `SELECT u.email, p.plan, to_char(p.created_at, 'YYYY-MM-DD') AS day,
            to_char(f.ends_at, 'YYYY-MM-DD') AS free_until
     FROM plan_interest p JOIN users u ON u.id = p.user_id
     LEFT JOIN founder_months f ON f.user_id = p.user_id ORDER BY p.created_at DESC LIMIT 200`
  );
  return res.rows;
}
