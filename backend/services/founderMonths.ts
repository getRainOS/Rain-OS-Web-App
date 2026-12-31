// services/founderMonths.ts — a free month of Pro for the first people who ask
// for early access. It starts by itself and ends by itself.
import { pool } from './db';
import { emailCode } from './dbService';

export const FOUNDER_PLACES = 20;
export const FOUNDER_DAYS = 30;
const PRO_LIMIT = 200;
const FREE_LIMIT = 5;
const PLACES_LOCK_KEY = 7342020;

// Turns on Pro if a place is left. Once per person, never for someone who
// already has a paid plan. True when it was given.
export async function grantFounderMonth(userId: string): Promise<boolean> {
  // The app shows the plan's name by this id (web-app/src/lib/plans.js).
  const proPrice = process.env.STRIPE_PRICE_ID_PRO || 'price_1SeCJH3NMjs4uYdgpi0xB0XN';
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const email = (await client.query('SELECT email FROM users WHERE id = $1', [userId])).rows[0]?.email;
    const hadOne = email && (await client.query('SELECT 1 FROM past_accounts WHERE email_code = $1 AND had_founder_month', [emailCode(email)])).rowCount;
    if (!email || hadOne) { await client.query('ROLLBACK'); return false; }
    // One at a time, so two people can't take the last place together.
    await client.query('SELECT pg_advisory_xact_lock($1)', [PLACES_LOCK_KEY]);
    const given = await client.query(
      `INSERT INTO founder_months (user_id, ends_at)
       SELECT id, NOW() + make_interval(days => $2::int) FROM users
       WHERE id = $1 AND stripe_price_id IS NULL AND (SELECT COUNT(*) FROM founder_months) < $3::int
       ON CONFLICT DO NOTHING`,
      [userId, FOUNDER_DAYS, FOUNDER_PLACES]
    );
    if (given.rowCount) {
      await client.query(
        `UPDATE users SET subscription_status = 'active', stripe_price_id = $2,
           usage = usage || jsonb_build_object('count', 0, 'limit', $3::int) WHERE id = $1`,
        [userId, proPrice, PRO_LIMIT]
      );
    }
    await client.query('COMMIT');
    return !!given.rowCount;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function founderStatus(userId: string) {
  const res = await pool.query(
    `SELECT (SELECT COUNT(*) FROM founder_months)::int AS taken, f.ends_at, f.ended
     FROM (SELECT 1) one LEFT JOIN founder_months f ON f.user_id = $1`,
    [userId]
  );
  const row = res.rows[0];
  return {
    founder: {
      places: FOUNDER_PLACES,
      days: FOUNDER_DAYS,
      placesLeft: Math.max(FOUNDER_PLACES - row.taken, 0),
      active: !!row.ends_at && !row.ended,
      until: row.ends_at ?? null,
    },
  };
}

// Back to the free plan when the month is over. Results stay.
export async function endFounderMonths(): Promise<number> {
  const res = await pool.query(
    `WITH over AS (UPDATE founder_months SET ended = TRUE WHERE NOT ended AND ends_at <= NOW() RETURNING user_id)
     UPDATE users SET stripe_price_id = NULL, usage = jsonb_set(usage, '{limit}', to_jsonb($1::int))
     WHERE id IN (SELECT user_id FROM over)`,
    [FREE_LIMIT]
  );
  await pool.query("DELETE FROM past_accounts WHERE deleted_at < NOW() - INTERVAL '1 year'");
  if (res.rowCount) console.log(`[founders] ended ${res.rowCount} free month(s)`);
  return res.rowCount ?? 0;
}

// They started paying: leave their plan alone when the month would have ended.
export async function closeFounderMonth(userId: string): Promise<void> {
  await pool.query('UPDATE founder_months SET ended = TRUE WHERE user_id = $1 AND NOT ended', [userId]);
}
