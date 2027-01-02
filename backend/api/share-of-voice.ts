// api/share-of-voice.ts — POST /api/sov  · GET /api/sov  · DELETE /api/sov
import express from 'express';
import { findUserByApiKey, incrementUserUsage } from '../services/dbService';
import { runShareOfVoiceAcrossEngines } from '../services/shareOfVoiceService';
import { laneOf } from '../services/lanes';
import { requestedEngine } from '../services/engines/requestEngine';
import { EngineError } from '../services/engines/engineError';
import { classifyGeminiError } from '../services/geminiErrors';
import { pool } from '../services/db';
import type { ApiError } from '../types';

export const SOV_COST = 3;

function getApiKey(req: express.Request): string | null {
  const h = req.headers.authorization;
  if (!h) return null;
  return (Array.isArray(h) ? h[0] : h)?.split(' ')[1] || null;
}

async function authUser(req: express.Request, res: express.Response) {
  const apiKey = getApiKey(req);
  if (!apiKey) { res.status(401).json({ error: 'unauthorized', message: 'API key missing' } as ApiError); return null; }
  const user = await findUserByApiKey(apiKey);
  if (!user) { res.status(401).json({ error: 'unauthorized', message: 'Invalid API key' } as ApiError); return null; }
  return user;
}

/* ── POST /api/sov ────────────────────────────────────────────────────────── */
export async function sovHandler(req: express.Request, res: express.Response) {
  const user = await authUser(req, res);
  if (!user) return;

  const businessPriceId = process.env.STRIPE_PRICE_ID_BUSINESS;
  if (!businessPriceId) {
    console.error('STRIPE_PRICE_ID_BUSINESS is not set; refusing plan-gated request');
    return res.status(500).json({ error: 'server_misconfigured', message: 'Plan check is temporarily unavailable. Please try again later.' } as ApiError);
  }
  if (user.stripePriceId !== businessPriceId) {
    return res.status(403).json({ error: 'plan_required', message: 'Who AI Recommends requires a Business plan. Upgrade to track how often Gemini cites your brand.' } as ApiError);
  }
  // Share of Voice asks the AI 3 separate questions, so it costs 3 analyses.
  if (user.usage.count + SOV_COST > user.usage.limit) {
    return res.status(429).json({ error: 'rate_limit_exceeded', message: `Who AI Recommends uses ${SOV_COST} analyses and you have ${Math.max(user.usage.limit - user.usage.count, 0)} left. Upgrade to continue.` } as ApiError);
  }

  const { name, brand, topic, url, competitors } = req.body as { name?: string; brand?: string; topic?: string; url?: string; competitors?: unknown };
  const rivals = Array.isArray(competitors)
    ? competitors.filter((c): c is string => typeof c === 'string').map(c => c.trim()).filter(c => c.length >= 2 && c.length <= 80).slice(0, 5)
    : [];

  if (!name || typeof name !== 'string' || name.trim().length < 1) {
    return res.status(400).json({ error: 'bad_request', message: 'name is required' } as ApiError);
  }
  if (name.length > 120) {
    return res.status(400).json({ error: 'bad_request', message: 'name is too long (max 120 characters)' } as ApiError);
  }
  if (!brand || typeof brand !== 'string' || brand.trim().length < 2) {
    return res.status(400).json({ error: 'bad_request', message: 'brand is required (min 2 characters)' } as ApiError);
  }
  if (brand.length > 200) {
    return res.status(400).json({ error: 'bad_request', message: 'brand too long (max 200 chars)' } as ApiError);
  }
  if (!topic || typeof topic !== 'string' || topic.trim().length < 3) {
    return res.status(400).json({ error: 'bad_request', message: 'topic is required (min 3 characters)' } as ApiError);
  }
  if (topic.length > 300) {
    return res.status(400).json({ error: 'bad_request', message: 'topic too long (max 300 chars)' } as ApiError);
  }

  let normalisedUrl: string | null = null;
  if (url && typeof url === 'string' && url.trim()) {
    let c = url.trim();
    if (!/^https?:\/\//i.test(c)) c = 'https://' + c;
    try { new URL(c); normalisedUrl = c; }
    catch { return res.status(400).json({ error: 'bad_request', message: 'url is malformed' } as ApiError); }
  }

  const picked = requestedEngine(req.body, user);
  if ('error' in picked) return res.status(400).json({ error: 'engine_unavailable', message: picked.error } as ApiError);

  try {
    const across = await runShareOfVoiceAcrossEngines(brand.trim(), topic.trim(), normalisedUrl, rivals, picked.location);
    const result = across.primary.result;
    const primaryEngine = across.primary.engine;
    const engineResults = across.perEngine.map(({ engine, result: r }) => ({
      engine,
      mentioned_count: r.mentionedCount,
      share_percent: r.sharePercent,
      brand_shares: r.brandShares,
      model_results: r.modelResults,
      competitors: r.competitors,
      recommendations: r.recommendations,
      summary: r.summary,
    }));

    // Persist to DB. overall_sov is no longer computed (it was an LLM
    // guess) — written as 0 with this comment, same placeholder pattern as
    // Citation Monitor's alignment_score, since the column is NOT NULL with
    // no default. cited_count is repurposed to hold the (now deterministic)
    // count of prompts that mentioned the brand. recommendations is now
    // deterministic advice built from the same facts (see
    // shareOfVoiceService.buildRecommendations), not an LLM guess.
    await pool.query(
      `INSERT INTO sov_checks (user_id, name, brand, topic, url, overall_sov, cited_count, model_results, top_competitors, recommendations, summary, brand_shares, share_percent, engine, lane, subject, engine_results)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
      [
        user.id,
        name.trim(),
        result.brand,
        result.topic,
        result.url,
        0,
        result.mentionedCount,
        JSON.stringify(result.modelResults),
        JSON.stringify(result.competitors),
        JSON.stringify(result.recommendations),
        result.summary,
        JSON.stringify(result.brandShares),
        result.sharePercent,
        primaryEngine,
        laneOf(req),
        typeof req.body?.subject === 'string' ? req.body.subject.trim().slice(0, 300) || null : null,
        JSON.stringify(engineResults),
      ]
    );

    const updated = await incrementUserUsage(user.id, SOV_COST);
    if (updated) res.setHeader('X-Usage-Info', JSON.stringify(updated.usage));

    return res.status(200).json({ success: true, data: { ...result, engine: primaryEngine, engineResults, name: name.trim() } });
  } catch (err) {
    if (err instanceof EngineError) return res.status(err.status).json({ error: err.code || 'engine_error', message: err.message } as ApiError);
    const { status, body } = classifyGeminiError(err, 'share-of-voice');
    return res.status(status).json(body as ApiError);
  }
}

/* ── GET /api/sov ─────────────────────────────────────────────────────────── */
export async function sovHistoryHandler(req: express.Request, res: express.Response) {
  const user = await authUser(req, res);
  if (!user) return;

  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const rows = await pool.query(
    `SELECT * FROM sov_checks WHERE user_id = $1 ORDER BY checked_at DESC LIMIT $2`,
    [user.id, limit]
  );

  const items = rows.rows.map((r: any) => ({
    id:               Number(r.id),
    name:             r.name,
    brand:            r.brand,
    topic:            r.topic,
    url:              r.url,
    overallSov:       r.overall_sov,
    citedCount:       r.cited_count,
    modelResults:     typeof r.model_results === 'string' ? JSON.parse(r.model_results) : r.model_results,
    topCompetitors:   typeof r.top_competitors === 'string' ? JSON.parse(r.top_competitors) : r.top_competitors,
    recommendations:  typeof r.recommendations === 'string' ? JSON.parse(r.recommendations) : r.recommendations,
    summary:          r.summary,
    engine:           r.engine || 'gemini',
    subject:          r.subject ?? null,
    brandShares:      typeof r.brand_shares === 'string' ? JSON.parse(r.brand_shares) : (r.brand_shares || []),
    sharePercent:     r.share_percent ?? null,
    checkedAt:        r.checked_at instanceof Date ? r.checked_at.toISOString() : r.checked_at,
  }));

  return res.status(200).json({ success: true, data: items });
}

/* ── DELETE /api/sov ─────────────────────────────────────────────────────── */
export async function sovDeleteHandler(req: express.Request, res: express.Response) {
  const user = await authUser(req, res);
  if (!user) return;

  const result = await pool.query(
    `DELETE FROM sov_checks WHERE user_id = $1`,
    [user.id]
  );
  return res.status(200).json({ success: true, deleted: result.rowCount || 0 });
}
