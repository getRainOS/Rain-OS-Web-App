// services/providerUsage.ts — counts calls to the outside services we pay for,
// and emails the Rain OS inbox when a day is far busier than usual. It warns;
// it never blocks a check.
export type Provider = 'gemini' | 'cloro' | 'dataforseo';

const NAMES: Record<Provider, string> = { gemini: 'Gemini', cloro: 'cloro (ChatGPT checks)', dataforseo: 'DataForSEO (Google AI, Perplexity, Claude and local checks)' };
const INBOX = 'support@getrainos.com';

// Below these daily counts nothing is unusual, however quiet the week was.
const QUIET_DAY: Record<Provider, number> = { gemini: 300, cloro: 60, dataforseo: 60 };
const TIMES_NORMAL = 3;

export function recordProviderCall(provider: Provider, costUsd: number | null = null): void {
  if (!process.env.DATABASE_URL) return;
  import('./db')
    .then(({ pool }) => pool.query(
      `INSERT INTO provider_calls_daily (day, provider, calls, cost_usd) VALUES (CURRENT_DATE, $1, 1, $2)
       ON CONFLICT (day, provider) DO UPDATE SET calls = provider_calls_daily.calls + 1, cost_usd = provider_calls_daily.cost_usd + EXCLUDED.cost_usd`,
      [provider, costUsd ?? 0]
    ))
    .catch(err => console.error('Counting a paid call failed:', err?.message || err));
}

export const alertLine = (provider: Provider, dailyAverage: number) =>
  Math.max(QUIET_DAY[provider], Math.ceil(dailyAverage * TIMES_NORMAL));

// 0: normal. 1: past the line. 2: three times past it, worth a second email.
export function alertLevel(provider: Provider, today: number, dailyAverage: number): 0 | 1 | 2 {
  const line = alertLine(provider, dailyAverage);
  return today >= line * 3 ? 2 : today >= line ? 1 : 0;
}

export async function checkProviderUsage(): Promise<number> {
  const { pool } = await import('./db');
  const { sendEmail } = await import('./emailService');
  const res = await pool.query(
    `SELECT t.provider, t.calls, t.cost_usd::float AS cost, t.alert_level,
            COALESCE((SELECT SUM(p.calls) FROM provider_calls_daily p
              WHERE p.provider = t.provider AND p.day >= CURRENT_DATE - 7 AND p.day < CURRENT_DATE), 0)::float / 7 AS average
     FROM provider_calls_daily t WHERE t.day = CURRENT_DATE`
  );
  let sent = 0;
  for (const r of res.rows) {
    const provider = r.provider as Provider;
    if (!NAMES[provider]) continue;
    const level = alertLevel(provider, r.calls, r.average);
    if (level <= r.alert_level) continue;
    const average = Math.round(r.average);
    await sendEmail(
      INBOX,
      `${level === 2 ? 'Urgent: ' : ''}${NAMES[provider].split(' (')[0]} use is high today`,
      `<p><strong>${r.calls.toLocaleString('en-US')} paid calls to ${NAMES[provider]} today.</strong> A usual day lately is about ${average.toLocaleString('en-US')}.</p>
${r.cost > 0 ? `<p>Cost reported so far today: $${r.cost.toFixed(2)}.</p>` : ''}
<p>This could be new customers, or one person running far too many checks. Nothing has been blocked.</p>
<p>See the numbers at <a href="https://getrainos.com/admin/usage">getrainos.com/admin/usage</a>, and check your balance with the provider. Days here follow UTC, so a new day starts at 7:00 AM in Phnom Penh.</p>`
    );
    await pool.query('UPDATE provider_calls_daily SET alert_level = $2 WHERE day = CURRENT_DATE AND provider = $1', [provider, level]);
    sent++;
  }
  return sent;
}

export async function providerTotals() {
  const { pool } = await import('./db');
  const res = await pool.query(
    `SELECT provider, COALESCE(SUM(calls) FILTER (WHERE day = CURRENT_DATE), 0)::int AS today, SUM(calls)::int AS month, SUM(cost_usd)::float AS cost
     FROM provider_calls_daily WHERE day > CURRENT_DATE - 30 GROUP BY provider ORDER BY provider`
  );
  return res.rows.map(r => ({ ...r, name: NAMES[r.provider as Provider] || r.provider }));
}
