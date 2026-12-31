// services/dbSetup.ts
import { pool } from './db';
// Fix: Import process to get correct types for process.exit
import process from 'process';

const createTableQuery = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  google_id TEXT UNIQUE,
  hashed_password TEXT,
  password_reset_token TEXT,
  password_reset_expires TIMESTAMPTZ,
  hashed_api_key TEXT UNIQUE NOT NULL,
  encrypted_api_key TEXT NOT NULL,
  stripe_customer_id TEXT UNIQUE,
  stripe_price_id TEXT,
  subscription_status TEXT NOT NULL,
  usage JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- AI Readiness / plugin cache (additive)
CREATE TABLE IF NOT EXISTS ai_content_profiles (
  content_id TEXT PRIMARY KEY,
  profile_data JSONB NOT NULL,
  fingerprint JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_content_profiles_updated_at ON ai_content_profiles(updated_at);

-- Citation Monitor history (additive)
CREATE TABLE IF NOT EXISTS citation_checks (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT,
  topic TEXT NOT NULL,
  topic_key TEXT NOT NULL,
  url TEXT,
  cited BOOLEAN NOT NULL,
  alignment_score INTEGER NOT NULL,
  sources JSONB NOT NULL,
  recommendations JSONB NOT NULL,
  summary TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_citation_checks_user_topic
  ON citation_checks(user_id, topic_key, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_citation_checks_user_checked_at
  ON citation_checks(user_id, checked_at DESC);
-- Additive migration for existing deployments (idempotent)
ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS name TEXT;
-- Which analyzed brand / website / piece a check was run for (see lib/subjects.js).
ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS subject TEXT;
-- Citation Monitor reports both: was the brand named in the answer, and was the site cited.
ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS brand TEXT;
ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS mentioned BOOLEAN;

-- Content analysis history (additive)
CREATE TABLE IF NOT EXISTS content_analyses (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT,
  url TEXT,
  repo TEXT,
  overall_score NUMERIC,
  ai_readability NUMERIC,
  digital_authority NUMERIC,
  conversion_readiness NUMERIC,
  product_discoverability NUMERIC,
  rag_readiness NUMERIC,
  local_presence NUMERIC,
  summary TEXT,
  result_json JSONB,
  analyzed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Additive migration for existing deployments (idempotent)
ALTER TABLE content_analyses ADD COLUMN IF NOT EXISTS rag_readiness NUMERIC;
ALTER TABLE content_analyses ADD COLUMN IF NOT EXISTS lane TEXT;
ALTER TABLE content_analyses ADD COLUMN IF NOT EXISTS content TEXT;
ALTER TABLE content_analyses ADD COLUMN IF NOT EXISTS repo TEXT;
ALTER TABLE content_analyses ADD COLUMN IF NOT EXISTS local_presence NUMERIC;
-- Re-analyses of the same piece share a series_id (the first run's id), so
-- the dashboard can trend one piece instead of blending unrelated ones.
ALTER TABLE content_analyses ADD COLUMN IF NOT EXISTS series_id BIGINT;
-- Hash of (content, module, industry, content type) so an unchanged piece can reuse its last result.
ALTER TABLE content_analyses ADD COLUMN IF NOT EXISTS content_hash TEXT;
CREATE INDEX IF NOT EXISTS idx_content_analyses_hash ON content_analyses(user_id, content_hash);

CREATE INDEX IF NOT EXISTS idx_content_analyses_user_analyzed_at
  ON content_analyses(user_id, analyzed_at DESC);

CREATE INDEX IF NOT EXISTS idx_content_analyses_user_lane
  ON content_analyses(user_id, lane);

-- Share of Voice history (additive)
CREATE TABLE IF NOT EXISTS sov_checks (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT,
  brand TEXT NOT NULL,
  topic TEXT NOT NULL,
  url TEXT,
  overall_sov INTEGER NOT NULL,
  cited_count INTEGER NOT NULL DEFAULT 0,
  model_results JSONB NOT NULL,
  top_competitors JSONB NOT NULL DEFAULT '[]',
  recommendations JSONB NOT NULL DEFAULT '[]',
  ai_volume_label TEXT NOT NULL DEFAULT 'Medium',
  ai_volume_estimate TEXT NOT NULL DEFAULT '',
  summary TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sov_checks_user_checked_at
  ON sov_checks(user_id, checked_at DESC);
-- Additive migration for existing deployments (idempotent)
ALTER TABLE sov_checks ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE sov_checks ADD COLUMN IF NOT EXISTS brand_shares JSONB NOT NULL DEFAULT '[]';
ALTER TABLE sov_checks ADD COLUMN IF NOT EXISTS share_percent INTEGER;

-- Brand Visibility / Sentiment history (additive)
CREATE TABLE IF NOT EXISTS brand_visibility_checks (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT,
  brand TEXT NOT NULL,
  topic TEXT NOT NULL,
  url TEXT,
  visibility_score INTEGER NOT NULL DEFAULT 0,
  mention_status TEXT NOT NULL DEFAULT 'not_mentioned',
  mention_position INTEGER,
  sentiment TEXT NOT NULL DEFAULT 'not_applicable',
  sentiment_explanation TEXT,
  answer_excerpt TEXT,
  sources JSONB NOT NULL DEFAULT '[]',
  competitors JSONB NOT NULL DEFAULT '[]',
  recommendations JSONB NOT NULL DEFAULT '[]',
  summary TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_brand_vis_checks_user_checked_at
  ON brand_visibility_checks(user_id, checked_at DESC);
-- Additive migration for existing deployments (idempotent)
ALTER TABLE brand_visibility_checks ADD COLUMN IF NOT EXISTS name TEXT;
`;

const addGithubColumnsQuery = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS github_id TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS github_login TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS encrypted_github_token TEXT;
`;

// Email confirmation (additive). DEFAULT true so existing users aren't retroactively
// locked out — createUser() explicitly sets false for new email/password signups only.
const addEmailConfirmationColumnsQuery = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_confirmed BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE users ADD COLUMN IF NOT EXISTS confirmation_token TEXT;
`;

// Display name (additive). Nullable — populated from the OAuth provider's
// profile on Google sign-in, or set by the user in Settings. Falls back to
// an email-derived guess in the UI when absent.
const addNameColumnQuery = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS name TEXT;
`;

// Durable OAuth state store — shared across all instances, TTL enforced via expires_at.
const createOAuthStatesQuery = `
CREATE TABLE IF NOT EXISTS oauth_states (
  nonce TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_oauth_states_expires_at ON oauth_states(expires_at);
-- Additive migration for existing deployments (idempotent). Lets GitHub
-- Connect return the user to the page they started from (e.g. URL Scanner,
-- Repo Analysis) instead of always landing on /repo-analysis.
ALTER TABLE oauth_states ADD COLUMN IF NOT EXISTS return_to TEXT;
`;

// Shared, global cache of domain -> inferred HQ country (Gemini-classified,
// not per-user). country_name is NULL when Gemini couldn't confidently place
// the domain — still cached, so we never re-ask about the same domain twice.
const createDomainCountriesQuery = `
CREATE TABLE IF NOT EXISTS domain_countries (
  domain TEXT PRIMARY KEY,
  country_name TEXT,
  country_iso TEXT,
  country_flag TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

// Weekly citation tracking (additive)
const createTrackedQueriesQuery = `
CREATE TABLE IF NOT EXISTS tracked_queries (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  topic TEXT NOT NULL,
  topic_key TEXT NOT NULL,
  url TEXT,
  next_run_at TIMESTAMPTZ NOT NULL,
  last_run_at TIMESTAMPTZ,
  last_cited BOOLEAN,
  pending_cited BOOLEAN,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  paused_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, topic_key)
);
CREATE INDEX IF NOT EXISTS idx_tracked_queries_due
  ON tracked_queries(next_run_at) WHERE paused_reason IS NULL;
CREATE INDEX IF NOT EXISTS idx_tracked_queries_user ON tracked_queries(user_id);
ALTER TABLE tracked_queries ADD COLUMN IF NOT EXISTS pending_cited BOOLEAN;
-- Without a website there is nothing to match sources against, so every check
-- would report "not cited". Pause those until a website is added.
UPDATE tracked_queries SET paused_reason = 'no_site' WHERE url IS NULL AND paused_reason IS NULL;
-- Weekly tracking also checks whether the answer names the brand (no website needed).
ALTER TABLE tracked_queries ADD COLUMN IF NOT EXISTS brand TEXT;
ALTER TABLE tracked_queries ADD COLUMN IF NOT EXISTS subject TEXT;
-- (After those tables are created.) Which analyzed subject a check was run for.
ALTER TABLE brand_visibility_checks ADD COLUMN IF NOT EXISTS subject TEXT;
ALTER TABLE sov_checks ADD COLUMN IF NOT EXISTS subject TEXT;

ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS tracked_query_id BIGINT
  REFERENCES tracked_queries(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_citation_checks_tracked
  ON citation_checks(tracked_query_id, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_citation_checks_source_checked_at
  ON citation_checks(source, checked_at);

ALTER TABLE users ADD COLUMN IF NOT EXISTS citation_alerts BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_digest_at TIMESTAMPTZ;
-- When the weekly email goes out, in the user's own time zone (null: Monday 9am US Eastern).
ALTER TABLE users ADD COLUMN IF NOT EXISTS digest_day SMALLINT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS digest_hour SMALLINT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS digest_tz TEXT;
-- Two-letter US state the user is in, for location-aware ChatGPT checks.
ALTER TABLE users ADD COLUMN IF NOT EXISTS location_state TEXT;

-- Which AI engine produced each visibility check. Everything so far ran on
-- Gemini with Google Search; ChatGPT and Claude will write their own ids.
ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS engine TEXT NOT NULL DEFAULT 'gemini';
ALTER TABLE brand_visibility_checks ADD COLUMN IF NOT EXISTS engine TEXT NOT NULL DEFAULT 'gemini';
ALTER TABLE sov_checks ADD COLUMN IF NOT EXISTS engine TEXT NOT NULL DEFAULT 'gemini';
ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS location_country TEXT;
ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS location_state TEXT;
ALTER TABLE tracked_queries ADD COLUMN IF NOT EXISTS location_country TEXT;
ALTER TABLE tracked_queries ADD COLUMN IF NOT EXISTS location_state TEXT;
ALTER TABLE tracked_queries ADD COLUMN IF NOT EXISTS engine_state JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE citation_checks ADD COLUMN IF NOT EXISTS lane TEXT;
ALTER TABLE brand_visibility_checks ADD COLUMN IF NOT EXISTS lane TEXT;
ALTER TABLE brand_visibility_checks ADD COLUMN IF NOT EXISTS engine_results JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE sov_checks ADD COLUMN IF NOT EXISTS lane TEXT;
ALTER TABLE sov_checks ADD COLUMN IF NOT EXISTS engine_results JSONB NOT NULL DEFAULT '[]'::jsonb;
CREATE TABLE IF NOT EXISTS product_facts (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  facts JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_facts_user ON product_facts(user_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS product_defaults (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  defaults JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Daily count of Gemini calls that used Google Search grounding, by feature.
CREATE TABLE IF NOT EXISTS grounded_calls_daily (
  day DATE NOT NULL,
  kind TEXT NOT NULL,
  calls INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind)
);

-- Which brand names belong to which website, so the dashboard can show every
-- result for a site even when the brand name differs from the domain.
CREATE TABLE IF NOT EXISTS brand_site_links (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brand_key TEXT NOT NULL,
  brand TEXT NOT NULL,
  site TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, brand_key, site)
);

-- A brand can belong to several sites. Tables made with the earlier
-- (user_id, brand_key) key are widened once.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'brand_site_links_pkey'
      AND conrelid = 'brand_site_links'::regclass
      AND array_length(conkey, 1) = 2
  ) THEN
    ALTER TABLE brand_site_links DROP CONSTRAINT brand_site_links_pkey;
    ALTER TABLE brand_site_links ADD PRIMARY KEY (user_id, brand_key, site);
  END IF;
END $$;
`;

// Schema changes are numbered migrations. A migration runs once, in its own
// transaction, and is recorded in schema_migrations. To change the schema, add
// a new entry at the end of MIGRATIONS; never edit one that has shipped.
// 001 is the original setup: every statement in it is idempotent, so databases
// created before migrations existed run it safely and just get recorded.
export interface Migration {
  id: string;
  statements: string[];
}

export const MIGRATIONS: Migration[] = [
  {
    id: '001_baseline',
    statements: [
      createTableQuery,
      addGithubColumnsQuery,
      addEmailConfirmationColumnsQuery,
      addNameColumnQuery,
      createOAuthStatesQuery,
      createDomainCountriesQuery,
      createTrackedQueriesQuery,
    ],
  },
  {
    // Removes the bot_visits table left by the AI crawler visits feature, which
    // was reverted. Safe to re-run: IF EXISTS.
    id: '003_drop_bot_visits',
    statements: ['DROP TABLE IF EXISTS bot_visits'],
  },
  {
    // Removes the AI readiness plugin cache. The table was created by 001 and is
    // no longer used by any code. Safe to re-run: IF EXISTS.
    id: '004_drop_ai_content_profiles',
    statements: [
      'DROP INDEX IF EXISTS idx_ai_content_profiles_updated_at',
      'DROP TABLE IF EXISTS ai_content_profiles',
    ],
  },
  {
    // Daily totals for page visits, free checks and signups by where people
    // came from. Totals only: nothing here points to a person.
    id: '005_site_counts',
    statements: [
      `CREATE TABLE IF NOT EXISTS site_counts_daily (
        day DATE NOT NULL,
        kind TEXT NOT NULL,
        label TEXT NOT NULL,
        source TEXT NOT NULL,
        total INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (day, kind, label, source)
      )`,
      'ALTER TABLE site_counts_daily ENABLE ROW LEVEL SECURITY',
    ],
  },
  {
    // Who asked for a paid plan before payments open, and which one.
    id: '006_plan_interest',
    statements: [
      `CREATE TABLE IF NOT EXISTS plan_interest (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        plan TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (user_id, plan)
      )`,
      'ALTER TABLE plan_interest ENABLE ROW LEVEL SECURITY',
    ],
  },
  {
    // The free month of Pro for the first people who ask for early access.
    // One row per person, kept after it ends so nobody gets a second one.
    id: '007_founder_months',
    statements: [
      `CREATE TABLE IF NOT EXISTS founder_months (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        ends_at TIMESTAMPTZ NOT NULL,
        ended BOOLEAN NOT NULL DEFAULT FALSE
      )`,
      'ALTER TABLE founder_months ENABLE ROW LEVEL SECURITY',
    ],
  },
  {
    // Calls a day to each outside service we pay for, for the usage alert.
    id: '008_provider_calls',
    statements: [
      `CREATE TABLE IF NOT EXISTS provider_calls_daily (
        day DATE NOT NULL,
        provider TEXT NOT NULL,
        calls INTEGER NOT NULL DEFAULT 0,
        cost_usd NUMERIC NOT NULL DEFAULT 0,
        alert_level SMALLINT NOT NULL DEFAULT 0,
        PRIMARY KEY (day, provider)
      )`,
      'ALTER TABLE provider_calls_daily ENABLE ROW LEVEL SECURITY',
    ],
  },
  {
    // Supabase lets anyone with the public key read and write tables that don't
    // have row level security. The server owns these tables, so it is not
    // affected. Every new table needs this line too (see tableLocks.test.ts).
    id: '009_lock_public_tables',
    statements: [
      'brand_site_links', 'domain_countries', 'grounded_calls_daily', 'product_defaults',
      'product_facts', 'schema_migrations', 'tracked_queries',
      // Already on in production, where it was set by hand. Here so a new database gets it too.
      'users', 'citation_checks', 'content_analyses', 'sov_checks', 'brand_visibility_checks', 'oauth_states',
    ].map(table => `ALTER TABLE IF EXISTS ${table} ENABLE ROW LEVEL SECURITY`),
  },
  {
    // What a deleted account already used of the free offer, so deleting it and
    // coming back doesn't start the offer over. The email is a one-way code.
    id: '010_past_accounts',
    statements: [
      `CREATE TABLE IF NOT EXISTS past_accounts (
        email_code TEXT PRIMARY KEY,
        analyses_used INTEGER NOT NULL DEFAULT 0,
        had_founder_month BOOLEAN NOT NULL DEFAULT FALSE,
        deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
      'ALTER TABLE past_accounts ENABLE ROW LEVEL SECURITY',
    ],
  },
];

// Stops two instances from migrating at once when they start together.
const MIGRATION_LOCK_KEY = 7342001;

export function pendingMigrations(all: Migration[], applied: Set<string>): Migration[] {
  return all.filter(m => !applied.has(m.id));
}

interface MigrationClient {
  query: (text: string, values?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }>;
  release: () => void;
}

export async function runMigrations(
  db: { connect: () => Promise<MigrationClient> },
  all: Migration[] = MIGRATIONS
): Promise<string[]> {
  const client = await db.connect();
  const ran: string[] = [];
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_KEY]);
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const done = await client.query('SELECT id FROM schema_migrations');
    const applied = new Set(done.rows.map(r => String(r.id)));
    for (const m of pendingMigrations(all, applied)) {
      await client.query('BEGIN');
      try {
        for (const statement of m.statements) await client.query(statement);
        await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [m.id]);
        await client.query('COMMIT');
        ran.push(m.id);
        console.log(`[migrations] applied ${m.id}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_KEY]).catch(() => {});
    client.release();
  }
  return ran;
}

export const setupDatabase = async () => {
  try {
    await runMigrations(pool);
    console.log('Database is ready.');
  } catch (error) {
    console.error('Error setting up database:', error);
    process.exit(1);
  }
};
