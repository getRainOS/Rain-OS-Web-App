// services/dbService.ts
// This service interacts with the PostgreSQL database.

// Fix: Import Buffer to make it available in this module.
import { Buffer } from 'buffer';
import type { User, SubscriptionStatus, PillarRecommendation, CitedSource } from '../types';
import { createHmac, randomBytes, createHash, createCipheriv, createDecipheriv } from 'crypto';
import { hashPassword } from './passwords';
import { pool } from './db';
import { isAdminEmail, STAFF_USAGE_LIMIT } from './planLimits';

// --- Crypto Helpers ---
const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;
const ENCRYPTION_SECRET = process.env.ENCRYPTION_SECRET;

if (!ENCRYPTION_SECRET || ENCRYPTION_SECRET.length !== 32) {
    throw new Error('ENCRYPTION_SECRET environment variable must be set and be 32 characters long.');
}
const secretKey = Buffer.from(ENCRYPTION_SECRET, 'utf8');

// ─── In-Memory Decryption Cache ───────────────────────────────────────────────
// Stores decrypted API keys to avoid expensive synchronous crypto on every lookup.
// Key: hashed_api_key (from DB); Value: { plainApiKey, cachedAt }
// TTL: 1 hour (3,600,000 ms) to balance security and performance.
interface CacheEntry {
  plainApiKey: string;
  cachedAt: number;
}
const CACHE_TTL_MS = 3600000; // 1 hour
const decryptionCache = new Map<string, CacheEntry>();

// Clear expired cache entries periodically (every 30 minutes)
const CACHE_CLEANUP_INTERVAL = 1800000; // 30 minutes
setInterval(() => {
  const now = Date.now();
  let cleared = 0;
  for (const [key, entry] of decryptionCache.entries()) {
    if (now - entry.cachedAt > CACHE_TTL_MS) {
      decryptionCache.delete(key);
      cleared++;
    }
  }
  if (cleared > 0) {
    console.log(`[Cache] Cleared ${cleared} expired decryption entries`);
  }
}, CACHE_CLEANUP_INTERVAL);

const encrypt = (text: string): string => {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, secretKey, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
};

// Decrypt with in-memory caching to avoid repeated synchronous crypto
const decryptWithCache = (encryptedText: string, hashedKey?: string): string => {
    // If we have a hashed key and it's in cache, return cached value
    if (hashedKey && decryptionCache.has(hashedKey)) {
      const cached = decryptionCache.get(hashedKey)!;
      // Validate cache TTL
      if (Date.now() - cached.cachedAt < CACHE_TTL_MS) {
        return cached.plainApiKey;
      } else {
        // Expired — remove from cache
        decryptionCache.delete(hashedKey);
      }
    }

    // Cache miss or no hashed key — perform decryption
    const plainKey = decryptSync(encryptedText);

    // If we have a hashed key, cache the result
    if (hashedKey) {
      decryptionCache.set(hashedKey, {
        plainApiKey: plainKey,
        cachedAt: Date.now(),
      });
    }

    return plainKey;
};

const decryptSync = (text: string): string => {
    const textParts = text.split(':');
    const iv = Buffer.from(textParts.shift()!, 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const decipher = createDecipheriv(ALGORITHM, secretKey, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
};

export const hash = (data: string) => createHash('sha256').update(data).digest('hex');

// --- DB to Application Mapper ---
const mapRowToUser = (row: any, hashedApiKey?: string): User => {
    if (!row) return null as any;
    const staff = isAdminEmail(row.email);
    return {
        id: row.id,
        email: row.email,
        name: row.name,
        googleId: row.google_id,
        githubId: row.github_id,
        githubLogin: row.github_login,
        hashedPassword: row.hashed_password,
        passwordResetToken: row.password_reset_token,
        passwordResetExpires: row.password_reset_expires,
        apiKey: decryptWithCache(row.encrypted_api_key, hashedApiKey),
        hashedApiKey: row.hashed_api_key,
        stripeCustomerId: row.stripe_customer_id,
        stripePriceId: row.stripe_price_id,
        subscriptionStatus: staff ? 'active' : row.subscription_status,
        emailConfirmed: row.email_confirmed,
        confirmationToken: row.confirmation_token,
        usage: staff ? { ...row.usage, limit: Math.max(row.usage?.limit ?? 0, STAFF_USAGE_LIMIT) } : row.usage,
        citationAlerts: row.citation_alerts !== false,
        digestDay: row.digest_day ?? null,
        digestHour: row.digest_hour ?? null,
        digestTz: row.digest_tz ?? null,
        locationState: row.location_state ?? null,
        createdAt: row.created_at,
    };
};


// --- User Management ---

export const findUserByEmail = async (email: string): Promise<User | null> => {
    const res = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

export const findUserById = async (id: string): Promise<User | null> => {
    const res = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

export const findUserByApiKey = async (apiKey: string): Promise<User | null> => {
    const apiKeyHash = hash(apiKey);
    const res = await pool.query('SELECT * FROM users WHERE hashed_api_key = $1', [apiKeyHash]);
    return res.rows[0] ? mapRowToUser(res.rows[0], apiKeyHash) : null;
};

export const findUserByStripeCustomerId = async (stripeCustomerId: string): Promise<User | null> => {
    const res = await pool.query('SELECT * FROM users WHERE stripe_customer_id = $1', [stripeCustomerId]);
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

export const findUserByGoogleId = async (googleId: string): Promise<User | null> => {
    const res = await pool.query('SELECT * FROM users WHERE google_id = $1', [googleId]);
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

export const findUserByGithubId = async (githubId: string): Promise<User | null> => {
    const res = await pool.query('SELECT * FROM users WHERE github_id = $1', [githubId]);
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

export const saveGithubAuth = async (userId: string, githubId: string, githubLogin: string, plainToken: string): Promise<User | null> => {
    const encryptedToken = encrypt(plainToken);
    const res = await pool.query(
        'UPDATE users SET github_id = $1, github_login = $2, encrypted_github_token = $3 WHERE id = $4 RETURNING *',
        [githubId, githubLogin, encryptedToken, userId]
    );
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

export const getUserGithubToken = async (userId: string): Promise<string | null> => {
    const res = await pool.query('SELECT encrypted_github_token FROM users WHERE id = $1', [userId]);
    if (!res.rows[0]?.encrypted_github_token) return null;
    return decryptWithCache(res.rows[0].encrypted_github_token);
};

export const disconnectGithub = async (userId: string): Promise<void> => {
    await pool.query(
        'UPDATE users SET github_id = NULL, github_login = NULL, encrypted_github_token = NULL WHERE id = $1',
        [userId]
    );
};

export const findUserByPasswordResetToken = async (hashedToken: string): Promise<User | null> => {
    const res = await pool.query(
        'SELECT * FROM users WHERE password_reset_token = $1 AND password_reset_expires > NOW()',
        [hashedToken]
    );
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

export const findUserByConfirmationToken = async (hashedToken: string): Promise<User | null> => {
    const res = await pool.query(
        'SELECT * FROM users WHERE confirmation_token = $1',
        [hashedToken]
    );
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

const FREE_ANALYSES = 5;

// A one-way code for an email, so a returning person can be recognised without
// keeping their address.
export const emailCode = (email: string) => createHmac('sha256', secretKey).update(`past-account:${email.toLowerCase()}`).digest('hex');

export const createUser = async (
    email: string,
    password?: string,
    googleId?: string,
    options?: { emailConfirmed?: boolean; confirmationToken?: string; name?: string }
): Promise<User> => {
    if (await findUserByEmail(email)) {
        throw new Error('User already exists');
    }

    const id = `user_${randomBytes(16).toString('hex')}`;
    const apiKey = `rain_os_key_${randomBytes(24).toString('hex')}`;
    const hashedApiKey = hash(apiKey);
    const encryptedApiKey = encrypt(apiKey);

    const emailConfirmed = options?.emailConfirmed ?? (password ? false : true);
    const confirmationToken = options?.confirmationToken;

    const newUser: Omit<User, 'apiKey' | 'createdAt'> & { encryptedApiKey: string, hashedPassword?: string } = {
        id,
        email: email.toLowerCase(),
        name: options?.name,
        googleId,
        hashedApiKey,
        encryptedApiKey,
        subscriptionStatus: 'active',
        emailConfirmed,
        confirmationToken,
        usage: { count: 0, limit: FREE_ANALYSES },
    };
    const past = await pool.query('SELECT analyses_used FROM past_accounts WHERE email_code = $1', [emailCode(email)]);
    if (past.rows[0]) newUser.usage.count = past.rows[0].analyses_used;
    if (password) {
        newUser.hashedPassword = hashPassword(password);
    }

    const query = `
        INSERT INTO users (id, email, name, google_id, hashed_password, hashed_api_key, encrypted_api_key, subscription_status, email_confirmed, confirmation_token, usage)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
    `;
    const values = [
        newUser.id, newUser.email, newUser.name, newUser.googleId, newUser.hashedPassword,
        newUser.hashedApiKey, newUser.encryptedApiKey, newUser.subscriptionStatus,
        newUser.emailConfirmed, newUser.confirmationToken,
        JSON.stringify(newUser.usage)
    ];

    const res = await pool.query(query, values);
    return mapRowToUser(res.rows[0], hashedApiKey);
};

export const updateUser = async (userId: string, updates: Partial<Pick<User, 'googleId' | 'hashedPassword' | 'passwordResetToken' | 'passwordResetExpires' | 'emailConfirmed' | 'name' | 'locationState'>> & { confirmationToken?: string | null }): Promise<User | null> => {
    const setClauses: string[] = [];
    const values: any[] = [userId];

    if (updates.googleId !== undefined) {
        values.push(updates.googleId);
        setClauses.push(`google_id = $${values.length}`);
    }
    if (updates.name !== undefined) {
        values.push(updates.name);
        setClauses.push(`name = $${values.length}`);
    }
    if (updates.locationState !== undefined) {
        values.push(updates.locationState);
        setClauses.push(`location_state = $${values.length}`);
    }
    if (updates.hashedPassword !== undefined) {
        values.push(updates.hashedPassword);
        setClauses.push(`hashed_password = $${values.length}`);
    }
    if (updates.passwordResetToken !== undefined) {
        values.push(updates.passwordResetToken);
        setClauses.push(`password_reset_token = $${values.length}`);
    }
    if (updates.passwordResetExpires !== undefined) {
        values.push(updates.passwordResetExpires);
        setClauses.push(`password_reset_expires = $${values.length}`);
    }
    if (updates.emailConfirmed !== undefined) {
        values.push(updates.emailConfirmed);
        setClauses.push(`email_confirmed = $${values.length}`);
    }
    if (updates.confirmationToken !== undefined) {
        values.push(updates.confirmationToken);
        setClauses.push(`confirmation_token = $${values.length}`);
    }
    
    if (setClauses.length === 0) {
        return findUserById(userId);
    }

    const query = `UPDATE users SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`;
    const res = await pool.query(query, values);
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};


export const regenerateUserApiKey = async (userId: string): Promise<User | null> => {
    const oldKeyRes = await pool.query('SELECT hashed_api_key FROM users WHERE id = $1', [userId]);
    const oldHashedApiKey = oldKeyRes.rows[0]?.hashed_api_key;
    const newApiKey = `rain_os_key_${randomBytes(24).toString('hex')}`;
    const newHashedApiKey = hash(newApiKey);
    const newEncryptedApiKey = encrypt(newApiKey);

    const query = `
        UPDATE users
        SET hashed_api_key = $1, encrypted_api_key = $2
        WHERE id = $3
        RETURNING *
    `;
    const res = await pool.query(query, [newHashedApiKey, newEncryptedApiKey, userId]);
    
    // Invalidate cache for old hashed key and return new key
    // (We don't have the old hash here, so full cache clear is safest)
    if (oldHashedApiKey) {
      decryptionCache.delete(oldHashedApiKey);
    }
    
    // mapRowToUser will decrypt the key correctly, returning the new raw key.
    return res.rows[0] ? mapRowToUser(res.rows[0], newHashedApiKey) : null;
};

// --- Subscription Management ---

export const updateUserSubscription = async (
    userId: string,
    updates: {
        stripeCustomerId?: string;
        subscriptionStatus?: SubscriptionStatus;
        stripePriceId?: string | null;
        usageLimit?: number;
    }
): Promise<User | null> => {
    const setClauses: string[] = [];
    const values: any[] = [userId];

    if (updates.stripeCustomerId !== undefined) {
        values.push(updates.stripeCustomerId);
        setClauses.push(`stripe_customer_id = $${values.length}`);
    }
    if (updates.subscriptionStatus !== undefined) {
        values.push(updates.subscriptionStatus);
        setClauses.push(`subscription_status = $${values.length}`);
    }
    if (updates.stripePriceId !== undefined) {
        values.push(updates.stripePriceId);
        setClauses.push(`stripe_price_id = $${values.length}`);
    }
    if (updates.usageLimit !== undefined) {
        values.push(updates.usageLimit);
        // Use jsonb_set to update a nested value in the JSONB column
        setClauses.push(`usage = jsonb_set(usage, '{limit}', $${values.length}::jsonb)`);
    }

    if (setClauses.length === 0) {
        return findUserById(userId);
    }
    
    const query = `UPDATE users SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`;
    const res = await pool.query(query, values);
    console.log(`Updated user ${userId} subscription. Status: ${res.rows[0]?.subscription_status}, Limit: ${res.rows[0]?.usage.limit}`);
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

// --- Usage Management ---

export const incrementUserUsage = async (userId: string, by: number = 1): Promise<User | null> => {
    const query = `
        UPDATE users
        SET usage = jsonb_set(usage, '{count}', ((usage->>'count')::int + $2)::text::jsonb)
        WHERE id = $1
        RETURNING *
    `;
    const res = await pool.query(query, [userId, by]);
    return res.rows[0] ? mapRowToUser(res.rows[0]) : null;
};

export const resetUserUsage = async (userId: string, reason: string = 'unspecified'): Promise<void> => {
    await pool.query("UPDATE users SET usage = jsonb_set(usage, '{count}', '0') WHERE id = $1", [userId]);
    console.log(`Reset usage for user ${userId} — reason: ${reason}.`);
};

export const resetAllUsersUsage = async (): Promise<number> => {
    const res = await pool.query("UPDATE users SET usage = jsonb_set(usage, '{count}', '0')");
    const count = res.rowCount || 0;
    console.log(`Reset usage for all ${count} users.`);
    return count;
};

// --- Batched Analysis Write (Analysis + Usage Increment) ───────────────────────
// Consolidates two N+1 queries (incrementUserUsage + saveAnalysis) into a single
// transaction for better performance and consistency.
export interface AnalysisData {
    content_hash?: string | null;
    previous_analysis_id?: number | null;
    title?: string | null;
    url?: string | null;
    repo?: string | null;
    overall_score?: number | null;
    ai_readability?: number | null;
    digital_authority?: number | null;
    conversion_readiness?: number | null;
    product_discoverability?: number | null;
    rag_readiness?: number | null;
    local_presence?: number | null;
    result_json?: any;
    lane?: string | null;
  summary?: string | null;
  content?: string | null;
}

// The user's most recent saved analysis of exactly this content, scored by
// the same engine version. Lets an unchanged piece reuse its result instead
// of asking Gemini again (and instead of spending a credit).
export const findAnalysisByContentHash = async (
    userId: string,
    contentHash: string,
    apiVersion: string
): Promise<{ id: number; result: any } | null> => {
    const res = await pool.query(
        `SELECT id, result_json FROM content_analyses
         WHERE user_id = $1 AND content_hash = $2 AND result_json->>'api_version' = $3
         ORDER BY id DESC LIMIT 1`,
        [userId, contentHash, apiVersion]
    );
    const row = res.rows[0];
    if (!row?.result_json) return null;
    const result = typeof row.result_json === 'string' ? JSON.parse(row.result_json) : row.result_json;
    return { id: Number(row.id), result };
};

const incrementUsageAndSaveAnalysisAttempt = async (
    userId: string,
    analysisData: AnalysisData
): Promise<{ updatedUser: User | null; analysisId: number | null }> => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Increment usage
        const usageRes = await client.query(
            `UPDATE users
             SET usage = jsonb_set(usage, '{count}', ((usage->>'count')::int + 1)::text::jsonb)
             WHERE id = $1
             RETURNING *`,
            [userId]
        );
        const updatedUser = usageRes.rows[0] ? mapRowToUser(usageRes.rows[0]) : null;

        // Save analysis in the same transaction
        // A re-analysis joins the series of the run it follows. The lookup is
        // scoped to the user, so another user's id can never be linked.
        let seriesId: number | null = null;
        if (analysisData.previous_analysis_id) {
            const prevRes = await client.query(
                `SELECT COALESCE(series_id, id) AS series FROM content_analyses WHERE id = $1 AND user_id = $2`,
                [analysisData.previous_analysis_id, userId]
            );
            seriesId = prevRes.rows[0] ? Number(prevRes.rows[0].series) : null;
        }

        const analysisRes = await client.query(
            `INSERT INTO content_analyses
          (user_id, title, url, repo, overall_score, ai_readability, digital_authority,
          conversion_readiness, product_discoverability, rag_readiness, local_presence, summary, result_json, lane, content, series_id, content_hash)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
          RETURNING id`,
            [
                userId,
                analysisData.title ?? null,
                analysisData.url ?? null,
                analysisData.repo ?? null,
                analysisData.overall_score ?? null,
                analysisData.ai_readability ?? null,
                analysisData.digital_authority ?? null,
                analysisData.conversion_readiness ?? null,
                analysisData.product_discoverability ?? null,
                analysisData.rag_readiness ?? null,
                analysisData.local_presence ?? null,
                analysisData.summary ?? null,
                analysisData.result_json ? JSON.stringify(analysisData.result_json) : null,
                analysisData.lane ?? null,
          analysisData.content ?? null,
                seriesId,
                analysisData.content_hash ?? null,
            ]
        );
        const analysisId = analysisRes.rows[0]?.id ?? null;

        await client.query('COMMIT');

        return { updatedUser, analysisId };
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Transaction error in incrementUsageAndSaveAnalysis:', err);
        throw err;
    } finally {
        client.release();
    }
};

export const incrementUsageAndSaveAnalysis = async (
    userId: string,
    analysisData: AnalysisData
): Promise<{ updatedUser: User | null; analysisId: number | null }> => {
    const MAX_RETRIES = 2;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            return await incrementUsageAndSaveAnalysisAttempt(userId, analysisData);
        } catch (err: any) {
            const isTransient =
                ['ECONNRESET', 'ETIMEDOUT', '57P01', '08006', '08003'].includes(err?.code) ||
                /connection|timeout/i.test(err?.message ?? '');
            if (attempt < MAX_RETRIES && isTransient) {
                await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
                continue;
            }
            throw err;
        }
    }
    throw new Error('incrementUsageAndSaveAnalysis failed after retries');
};

// --------------------------
// Citation Monitor history
// --------------------------

export interface CitationCheckRecord {
  subject?: string | null; // analyzed brand / website / piece the check was run for
  brand?: string | null;   // name looked for in the answer
  mentioned?: boolean | null; // the answer names the brand (null: no brand given)
  id: number;
  name: string | null;
  topic: string;
  url: string | null;
  cited: boolean;
  alignmentScore: number;
  sources: CitedSource[];
  recommendations: string[];
  summary: string | null;
  source: 'manual' | 'scheduled';
  engine: string;
  locationCountry: string | null;
  locationState: string | null;
  checkedAt: string;
}

const mapCitationRow = (row: any): CitationCheckRecord => ({
  id: Number(row.id),
  name: row.name,
  topic: row.topic,
  url: row.url,
  cited: row.cited,
  alignmentScore: row.alignment_score,
  sources: Array.isArray(row.sources) ? row.sources : [],
  recommendations: Array.isArray(row.recommendations) ? row.recommendations : [],
  summary: row.summary,
  source: row.source === 'scheduled' ? 'scheduled' : 'manual',
  engine: row.engine || 'gemini',
  subject: row.subject ?? null,
  brand: row.brand ?? null,
  mentioned: typeof row.mentioned === 'boolean' ? row.mentioned : null,
  locationCountry: row.location_country ?? null,
  locationState: row.location_state ?? null,
  checkedAt: row.checked_at instanceof Date ? row.checked_at.toISOString() : row.checked_at,
});

export const normaliseTopicKey = (topic: string): string =>
  topic.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 500);

export const saveCitationCheck = async (
  userId: string,
  data: {
    name: string;
    topic: string;
    url: string | null;
    cited: boolean;
    alignmentScore: number;
    sources: CitedSource[];
    recommendations: string[];
    summary?: string;
    source?: 'manual' | 'scheduled';
    trackedQueryId?: number | null;
    engine?: string;
    locationCountry?: string | null;
    locationState?: string | null;
    lane?: string | null;
    subject?: string | null;
    brand?: string | null;
    mentioned?: boolean | null;
  }
): Promise<CitationCheckRecord | null> => {
  const topicKey = normaliseTopicKey(data.topic);
  const res = await pool.query(
    `INSERT INTO citation_checks
       (user_id, name, topic, topic_key, url, cited, alignment_score, sources, recommendations, summary, source, tracked_query_id, engine, location_country, location_state, lane, subject, brand, mentioned)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
     RETURNING *`,
    [
      userId,
      data.name,
      data.topic,
      topicKey,
      data.url,
      data.cited,
      Math.max(0, Math.min(100, Math.round(data.alignmentScore))),
      JSON.stringify(data.sources || []),
      JSON.stringify(data.recommendations || []),
      data.summary || null,
      data.source || 'manual',
      data.trackedQueryId ?? null,
      data.engine || 'gemini',
      data.locationCountry ?? null,
      data.locationState ?? null,
      data.lane ?? null,
      data.subject ?? null,
      data.brand ?? null,
      data.mentioned ?? null,
    ]
  );
  return res.rows[0] ? mapCitationRow(res.rows[0]) : null;
};

export const getCitationChecksByTopic = async (
  userId: string,
  topic: string,
  limit = 20,
  engine: string = 'gemini'
): Promise<CitationCheckRecord[]> => {
  const topicKey = normaliseTopicKey(topic);
  const res = await pool.query(
    `SELECT * FROM citation_checks
     WHERE user_id = $1 AND topic_key = $2 AND ($4 = 'all' OR engine = $4)
     ORDER BY checked_at DESC
     LIMIT $3`,
    [userId, topicKey, limit, engine]
  );
  return res.rows.map(mapCitationRow);
};

export const getCitationChecksByUser = async (
  userId: string,
  limit = 50,
  engine: string = 'gemini'
): Promise<CitationCheckRecord[]> => {
  const res = await pool.query(
    `SELECT * FROM citation_checks
     WHERE user_id = $1 AND ($3 = 'all' OR engine = $3)
     ORDER BY checked_at DESC
     LIMIT $2`,
    [userId, limit, engine]
  );
  return res.rows.map(mapCitationRow);
};

export const deleteCitationCheck = async (
  userId: string,
  id: number
): Promise<boolean> => {
  const res = await pool.query(
    `DELETE FROM citation_checks WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return (res.rowCount || 0) > 0;
};

export const deleteCitationChecksByUser = async (
  userId: string,
  opts: { topicKey?: string } = {}
): Promise<number> => {
  let res;
  if (opts.topicKey) {
    const key = normaliseTopicKey(opts.topicKey);
    res = await pool.query(
      `DELETE FROM citation_checks WHERE user_id = $1 AND topic_key = $2`,
      [userId, key]
    );
  } else {
    res = await pool.query(
      `DELETE FROM citation_checks WHERE user_id = $1`,
      [userId]
    );
  }
  return res.rowCount || 0;
};

// --------------------------
// Brand Visibility / Sentiment history
// --------------------------
export interface BrandVisibilityRecord {
  subject?: string | null;
  id: number;
  name: string | null;
  brand: string;
  topic: string;
  url: string | null;
  visibility_score: number;
  mention_status: string;
  mention_position: number | null;
  sentiment: string;
  sentiment_explanation: string | null;
  answer_excerpt: string | null;
  sources: CitedSource[];
  competitors: string[];
  recommendations: string[];
  summary: string | null;
  engine: string;
  checked_at: string;
}

const mapBrandVisRow = (row: any): BrandVisibilityRecord => ({
  id: Number(row.id),
  name: row.name ?? null,
  brand: row.brand,
  topic: row.topic,
  url: row.url ?? null,
  visibility_score: row.visibility_score !== null ? Number(row.visibility_score) : 0,
  mention_status: row.mention_status ?? 'not_mentioned',
  mention_position: row.mention_position !== null ? Number(row.mention_position) : null,
  sentiment: row.sentiment ?? 'not_applicable',
  sentiment_explanation: row.sentiment_explanation ?? null,
  answer_excerpt: row.answer_excerpt ?? null,
  sources: Array.isArray(row.sources) ? row.sources : (typeof row.sources === 'string' ? JSON.parse(row.sources) : []),
  competitors: Array.isArray(row.competitors) ? row.competitors : (typeof row.competitors === 'string' ? JSON.parse(row.competitors) : []),
  recommendations: Array.isArray(row.recommendations) ? row.recommendations : (typeof row.recommendations === 'string' ? JSON.parse(row.recommendations) : []),
  summary: row.summary ?? null,
  engine: row.engine || 'gemini',
  subject: row.subject ?? null,
  checked_at: row.checked_at instanceof Date ? row.checked_at.toISOString() : row.checked_at,
});

export const saveBrandVisibilityCheck = async (
  userId: string,
  data: {
    name: string;
    brand: string;
    topic: string;
    url?: string | null;
    visibility_score?: number;
    mention_status?: string;
    mention_position?: number | null;
    sentiment?: string;
    sentiment_explanation?: string;
    answer_excerpt?: string;
    sources?: CitedSource[];
    competitors?: string[];
    recommendations?: string[];
    summary?: string;
    engine?: string;
    lane?: string | null;
    subject?: string | null;
    engine_results?: unknown[];
  }
): Promise<BrandVisibilityRecord | null> => {
  const res = await pool.query(
    `INSERT INTO brand_visibility_checks
       (user_id, name, brand, topic, url, visibility_score, mention_status, mention_position,
        sentiment, sentiment_explanation, answer_excerpt, sources, competitors, recommendations, summary, engine, lane, subject, engine_results)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
     RETURNING *`,
    [
      userId,
      data.name,
      data.brand,
      data.topic,
      data.url ?? null,
      data.visibility_score ?? 0,
      data.mention_status ?? 'not_mentioned',
      data.mention_position ?? null,
      data.sentiment ?? 'not_applicable',
      data.sentiment_explanation ?? null,
      data.answer_excerpt ?? null,
      JSON.stringify(data.sources || []),
      JSON.stringify(data.competitors || []),
      JSON.stringify(data.recommendations || []),
      data.summary ?? null,
      data.engine || 'gemini',
      data.lane ?? null,
      data.subject ?? null,
      JSON.stringify(data.engine_results || []),
    ]
  );
  return res.rows[0] ? mapBrandVisRow(res.rows[0]) : null;
};

export const getBrandVisibilityChecksByUser = async (
  userId: string,
  limit = 50
): Promise<BrandVisibilityRecord[]> => {
  const res = await pool.query(
    `SELECT id, name, brand, topic, url, visibility_score, mention_status, mention_position,
            sentiment, sentiment_explanation, answer_excerpt, sources, competitors,
            recommendations, summary, engine, checked_at
     FROM brand_visibility_checks
     WHERE user_id = $1
     ORDER BY checked_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return res.rows.map(mapBrandVisRow);
};

export const deleteBrandVisibilityChecksByUser = async (userId: string): Promise<number> => {
  const res = await pool.query(
    `DELETE FROM brand_visibility_checks WHERE user_id = $1`,
    [userId]
  );
  return res.rowCount || 0;
};

// --------------------------
// Content analysis history
// --------------------------

export interface AnalysisRecord {
  [detail: string]: any; // per-pillar breakdowns from result_json
  subScores?: Array<{ category: string; label: string; score: number }>;
  id: number;
  title: string | null;
  url: string | null;
  repo: string | null;
  overall_score: number | null;
  ai_readability: number | null;
  digital_authority: number | null;
  conversion_readiness: number | null;
  product_discoverability: number | null;
  rag_readiness: number | null;
  local_presence: number | null;
  summary: string | null;
  analyzed_at: string;
  lane: string | null;
  content: string | null;
  recommendations: PillarRecommendation[];
  series_id: number | null;
}

const DETAIL_KEYS = [
  'ai_readability_detail', 'digital_authority_detail', 'conversion_readiness_detail',
  'product_discoverability_detail', 'rag_readiness_detail', 'local_presence_detail',
  'readability_metrics', 'authorship', 'measured_checks', 'page_access', 'content_type', 'brand', 'state',
] as const;

const mapAnalysisRow = (row: any): AnalysisRecord => ({
  id: Number(row.id),
  title: row.title ?? null,
  url: row.url ?? null,
  repo: row.repo ?? null,
  overall_score: row.overall_score !== null ? Number(row.overall_score) : null,
  ai_readability: row.ai_readability !== null ? Number(row.ai_readability) : null,
  digital_authority: row.digital_authority !== null ? Number(row.digital_authority) : null,
  conversion_readiness: row.conversion_readiness !== null ? Number(row.conversion_readiness) : null,
  product_discoverability: row.product_discoverability !== null ? Number(row.product_discoverability) : null,
  rag_readiness: row.rag_readiness !== null ? Number(row.rag_readiness) : null,
  local_presence: row.local_presence !== null ? Number(row.local_presence) : null,
  summary: row.summary ?? null,
  analyzed_at: row.analyzed_at instanceof Date ? row.analyzed_at.toISOString() : row.analyzed_at,
  lane: row.lane ?? null,
  content: row.content ?? null,
  series_id: row.series_id != null ? Number(row.series_id) : null,
  // The per-pillar breakdowns, so a reopened analysis shows the same detail
  // under each pillar as when it was first run.
  ...(() => {
    try {
      const parsed = typeof row.result_json === 'string' ? JSON.parse(row.result_json) : row.result_json;
      const out: Record<string, any> = {};
      for (const k of DETAIL_KEYS) if (parsed?.[k] != null) out[k] = parsed[k];
      return out;
    } catch { return {}; }
  })(),
  // Sub-scores, so a reopened analysis can still tell the rewrite its weak spots.
  subScores: (() => {
    try {
      const parsed = typeof row.result_json === 'string' ? JSON.parse(row.result_json) : row.result_json;
      return Array.isArray(parsed?.subScores)
        ? parsed.subScores.filter((x: any) => x && typeof x.score === 'number' && typeof x.label === 'string')
          .map((x: any) => ({ category: String(x.category || ''), label: x.label, score: x.score }))
        : [];
    } catch { return []; }
  })(),
  recommendations: (() => {
    try {
      const parsed = typeof row.result_json === 'string' ? JSON.parse(row.result_json) : row.result_json;
      const arr = Array.isArray(parsed?.recommendations) ? parsed.recommendations : [];
      return arr
        .map((item: any) => {
          if (typeof item === 'string' && item.trim()) return { pillar: null, text: item.trim() };
          if (item && typeof item === 'object' && typeof item.text === 'string' && item.text.trim()) {
            return {
              pillar: typeof item.pillar === 'string' ? item.pillar : null, text: item.text.trim(),
              ...(typeof item.id === 'string' ? { id: item.id } : {}),
              ...(item.source === 'measured' || item.source === 'judged' ? { source: item.source } : {}),
              ...(typeof item.metric === 'string' ? { metric: item.metric } : {}),
              ...(typeof item.sub === 'string' ? { sub: item.sub } : {}),
            };
          }
          return null;
        })
        .filter(Boolean);
    } catch {
      return [];
    }
  })(),
});

export const saveAnalysis = async (
  userId: string,
  data: {
    title?: string | null;
    url?: string | null;
    overall_score?: number | null;
    ai_readability?: number | null;
    digital_authority?: number | null;
    conversion_readiness?: number | null;
    product_discoverability?: number | null;
    rag_readiness?: number | null;
    summary?: string | null;
    result_json?: any;
  }
): Promise<AnalysisRecord | null> => {
  const res = await pool.query(
    `INSERT INTO content_analyses
       (user_id, title, url, overall_score, ai_readability, digital_authority,
        conversion_readiness, product_discoverability, rag_readiness, summary, result_json)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      userId,
      data.title ?? null,
      data.url ?? null,
      data.overall_score ?? null,
      data.ai_readability ?? null,
      data.digital_authority ?? null,
      data.conversion_readiness ?? null,
      data.product_discoverability ?? null,
      data.rag_readiness ?? null,
      data.summary ?? null,
      data.result_json ? JSON.stringify(data.result_json) : null,
    ]
  );
  return res.rows[0] ? mapAnalysisRow(res.rows[0]) : null;
};

export const getAnalysesCountByUser = async (
  userId: string,
  lane?: string | null
): Promise<number> => {
  // Scans and repo runs saved before they recorded a lane have none; they show in every lane.
  const laneFilter = lane ? 'AND (lane = $2 OR lane IS NULL)' : '';
  const params = lane ? [userId, lane] : [userId];
  const res = await pool.query(
    `SELECT COUNT(*) FROM content_analyses WHERE user_id = $1 ${laneFilter}`,
    params
  );
  return parseInt(res.rows[0].count, 10);
};

export const getAnalysesByUser = async (
  userId: string,
  limit = 50,
  lane?: string | null
): Promise<AnalysisRecord[]> => {
  const laneFilter = lane ? 'AND (lane = $3 OR lane IS NULL)' : '';
  const params = lane ? [userId, limit, lane] : [userId, limit];
  const res = await pool.query(
    `SELECT id, title, url, repo, overall_score, ai_readability, digital_authority,
            conversion_readiness, product_discoverability, rag_readiness, local_presence, summary, analyzed_at, lane, result_json, series_id
     FROM content_analyses
     WHERE user_id = $1 ${laneFilter}
     ORDER BY analyzed_at DESC
     LIMIT $2`,
    params
  );
  return res.rows.map(mapAnalysisRow);
};

export const getAnalysisById = async (
  userId: string,
  id: number
): Promise<AnalysisRecord | null> => {
  const res = await pool.query(
    `SELECT id, title, url, repo, overall_score, ai_readability, digital_authority,
      conversion_readiness, product_discoverability, rag_readiness, local_presence,
      summary, analyzed_at, lane, result_json, series_id, content
      FROM content_analyses
      WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return res.rows[0] ? mapAnalysisRow(res.rows[0]) : null;
};

export const deleteAnalysis = async (
  userId: string,
  id: number
): Promise<boolean> => {
  const res = await pool.query(
    `DELETE FROM content_analyses WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return (res.rowCount || 0) > 0;
};

export const setCitationAlerts = async (userId: string, enabled: boolean): Promise<void> => {
  await pool.query('UPDATE users SET citation_alerts = $2 WHERE id = $1', [userId, enabled]);
};

export const setDigestSchedule = async (userId: string, day: number, hour: number, tz: string): Promise<void> => {
  await pool.query('UPDATE users SET digest_day = $2, digest_hour = $3, digest_tz = $4 WHERE id = $1', [userId, day, hour, tz]);
};

// Permanently removes an account. Every table keyed to the user cascades from
// users; oauth_states has no foreign key, so it is cleared explicitly.
export const deleteUserAccount = async (userId: string): Promise<void> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Kept for a year: only what they used of the free offer, against a code made
    // from their email that can't be turned back into it.
    const row = (await client.query(
      `SELECT email, LEAST((usage->>'count')::int, $2::int) AS used, EXISTS (SELECT 1 FROM founder_months WHERE user_id = $1) AS founder
       FROM users WHERE id = $1`, [userId, FREE_ANALYSES])).rows[0];
    if (row && (row.used > 0 || row.founder)) {
      await client.query(
        `INSERT INTO past_accounts (email_code, analyses_used, had_founder_month) VALUES ($1, $2, $3)
         ON CONFLICT (email_code) DO UPDATE SET analyses_used = GREATEST(past_accounts.analyses_used, EXCLUDED.analyses_used),
           had_founder_month = past_accounts.had_founder_month OR EXCLUDED.had_founder_month, deleted_at = NOW()`,
        [emailCode(row.email), row.founder ? FREE_ANALYSES : row.used, row.founder]);
    }
    await client.query('DELETE FROM oauth_states WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM users WHERE id = $1', [userId]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};

// The newest check for this question, site and engine within the window, so
// a repeat check can be answered instantly instead of asking the AI again.
export const findRecentCitationCheck = async (
  userId: string,
  topic: string,
  url: string | null,
  engine: string,
  withinHours: number,
  location: { country: string; state: string | null } = { country: 'US', state: null }
): Promise<CitationCheckRecord | null> => {
  const res = await pool.query(
    `SELECT * FROM citation_checks
     WHERE user_id = $1 AND topic_key = $2 AND engine = $3
       AND url IS NOT DISTINCT FROM $4
       AND checked_at > NOW() - ($5::float8 * INTERVAL '1 hour')
       AND COALESCE(location_country, 'US') = $6
       AND location_state IS NOT DISTINCT FROM $7
     ORDER BY checked_at DESC LIMIT 1`,
    [userId, normaliseTopicKey(topic), engine, url, withinHours, location.country, location.state]
  );
  return res.rows[0] ? mapCitationRow(res.rows[0]) : null;
};

// Change the brand name saved with an analysis (URL Scanner pre-fills it from
// the page; the user can correct it). Empty clears it.
export const setAnalysisBrand = async (userId: string, id: number, brand: string | null): Promise<boolean> => {
  const res = await pool.query(
    `UPDATE content_analyses
        SET result_json = COALESCE(result_json, '{}'::jsonb) || jsonb_build_object('brand', $3::text, 'brandFromPage', false)
      WHERE id = $1 AND user_id = $2`,
    [id, userId, brand]
  );
  return (res.rowCount || 0) > 0;
};
