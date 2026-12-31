// services/analyzeController.ts
// Route handlers for POST /api/analyze and GET /api/capabilities.
// Auth, usage-check, and incrementing all live here — keeping api/index.ts thin.
import { usState } from './planLimits';
import express from 'express';
import { analyzeContent, API_VERSION, generateTitles, generateDescription, summarizeContent } from './geminiService';
import { createHash } from 'crypto';
import { findUserByApiKey, incrementUsageAndSaveAnalysis, findAnalysisByContentHash } from './dbService';
import { classifyGeminiError } from './geminiErrors';
import { takeScoredRewrite } from './scoredRewrites';
import type { ApiError, CapabilitiesResponse, AnalysisResponse } from '../types';
const PHASE2_SUB_SCORES = [
'sectionConceptIsolation',
'instructionDeterminism',
'retrievalAnswerability',
'semanticRedundancyScore',
'socialProofMarkup',
'contentChunkingQuality',
'informationGainScore',
'citationReadiness',
'entityLinkability',
'topicalDepthScore',
'queryAlignmentScore',
'multimodalReadiness',
'productVariantCoverage',
'merchantIdentityClarity',
];
function getApiKey(req: express.Request): string | null {
const header = req.headers.authorization;
if (!header) return null;
return (Array.isArray(header) ? header[0] : header)?.split(' ')[1] || null;
}
export async function handleAnalyze(req: express.Request, res: express.Response) {
const apiKey = getApiKey(req);
if (!apiKey) {
return res.status(401).json({ error: 'unauthorized', message: 'API key missing' } as ApiError);
}
const user = await findUserByApiKey(apiKey);
if (!user) {
return res.status(401).json({ error: 'unauthorized', message: 'Invalid API key' } as ApiError);
}



if (user.subscriptionStatus !== 'active') {
return res.status(402).json({ error: 'payment_required', message: 'Active subscription required' } as ApiError);
}
if (user.usage.count >= user.usage.limit) {
return res.status(429).json({ error: 'rate_limit_exceeded', message: 'Usage limit reached. Upgrade to continue.' } as ApiError);
}
const { content, industry, module, lane, title, url, contentType, previousAnalysisId } = req.body as { content?: string; industry?: string; module?: string; lane?: string; title?: string; url?: string; contentType?: string; previousAnalysisId?: unknown };
const prevId = Number(previousAnalysisId);
const previous_analysis_id = Number.isInteger(prevId) && prevId > 0 ? prevId : null;
  // Safeguard backend memory
  const safeContent = typeof content === "string" ? content.slice(0, 12000) : "";
const analysisModule: 'general' | 'product_sellers' | 'developers' | 'local_business' | 'vibe_coders' =
  module === 'product_sellers' || module === 'developers' || module === 'local_business' || module === 'vibe_coders' ? module : 'general';
if (!content || typeof content !== 'string' || content.trim().length < 10) {
return res.status(400).json({ error: 'bad_request', message: 'content is required (minimum 10 characters)' } as ApiError);
}
if (!title || typeof title !== 'string' || !title.trim()) {
return res.status(400).json({ error: 'bad_request', message: 'title is required' } as ApiError);
}
try {
const safeContentType = typeof contentType === 'string' && contentType.trim() ? contentType.trim().slice(0, 60) : undefined;
// Same content, module, industry and content type as an earlier run: reuse that
// result. No Gemini call, no credit spent, and no new point on the trend line.
const contentHash = createHash('sha256')
  .update(JSON.stringify([safeContent.trim(), analysisModule, industry || '', safeContentType || '']))
  .digest('hex');
const earlier = await findAnalysisByContentHash(user.id, contentHash, API_VERSION);
if (earlier) {
  return res.status(200).json({ success: true, data: earlier.result, ...earlier.result, analysisId: earlier.id, reused: true });
}
// An accepted rewrite was already scored when it was made: save that score.
const result = takeScoredRewrite(user.id, content, analysisModule)
  ?? await analyzeContent(content, industry || 'General / Other', analysisModule, safeContentType);

// ─── Batched Transaction: Increment Usage + Save Analysis ─────────────────────
// Consolidate N+1 queries into a single transaction for better performance.
// This replaces separate incrementUserUsage() and saveAnalysis() calls.
const typedResult = result as AnalysisResponse;
const pillar = typedResult.pillarScores || { aiReadability: 0, digitalAuthority: 0, contentQuality: 0, technicalSymmetry: 0 };

const { updatedUser, analysisId } = await incrementUsageAndSaveAnalysis(user.id, {
  previous_analysis_id,
  title: title.trim(),
  url: typeof url === 'string' && url.trim() ? url.trim() : null,
  overall_score: typeof typedResult.overallScore === 'number' ? typedResult.overallScore : null,
  ai_readability: typeof pillar?.aiReadability === 'number' ? pillar.aiReadability : null,
  digital_authority: typeof pillar?.digitalAuthority === 'number' ? pillar.digitalAuthority : null,
  conversion_readiness: typeof pillar?.conversionReadiness === 'number' ? pillar.conversionReadiness : null,
  product_discoverability: typeof pillar?.productDiscoverability === 'number' ? pillar.productDiscoverability : null,
  rag_readiness: typeof pillar?.ragReadiness === 'number' ? pillar.ragReadiness : null,
  local_presence: typeof pillar?.localPresence === 'number' ? pillar.localPresence : null,
  summary: typeof typedResult.summary === 'string' ? typedResult.summary : null,
  // The business or brand behind this piece, if given: monitoring looks for this name.
  result_json: { ...result, brand: typeof (req.body as any)?.brand === 'string' ? (req.body as any).brand.trim().slice(0, 120) || null : null, state: usState((req.body as any)?.state) },
  content_hash: contentHash,
  content: safeContent,
  lane: lane ?? null,
});

if (updatedUser) {
  res.setHeader('X-Usage-Info', JSON.stringify(updatedUser.usage));
}

if (!analysisId) {
  console.warn(`Analysis saved but ID not returned for user ${user.id}`);
}

return res.status(200).json({ success: true, data: result, ...result, analysisId });
} catch (error) {
const { status, body } = classifyGeminiError(error, 'analyze');
return res.status(status).json(body as ApiError);
}
}
// POST /api/quick-tool — lightweight single-purpose Gemini helpers
// (suggest titles, write a meta description, summarize) used by the
// Content Optimizer's "Quick Tools" panel. Kept separate from
// handleAnalyze, which always runs the full multi-pillar scoring pass
// and was never meant to serve these.
// Quick Tools don't use up analyses, so this caps what one account can cost in a
// day. In memory is enough: a restart resetting it early is harmless.
const QUICK_TOOL_DAILY_LIMIT = 40;
const quickToolUses = new Map<string, number[]>();
export function takeQuickToolSlot(userId: string, now = Date.now()): boolean {
const recent = (quickToolUses.get(userId) || []).filter(t => now - t < 24 * 60 * 60 * 1000);
const ok = recent.length < QUICK_TOOL_DAILY_LIMIT;
if (ok) recent.push(now);
quickToolUses.set(userId, recent);
return ok;
}

export async function handleQuickTool(req: express.Request, res: express.Response) {
const apiKey = getApiKey(req);
if (!apiKey) {
return res.status(401).json({ error: 'unauthorized', message: 'API key missing' } as ApiError);
}
const user = await findUserByApiKey(apiKey);
if (!user) {
return res.status(401).json({ error: 'unauthorized', message: 'Invalid API key' } as ApiError);
}
if (user.subscriptionStatus !== 'active') {
return res.status(402).json({ error: 'payment_required', message: 'Active subscription required' } as ApiError);
}

const { action, content } = req.body as { action?: string; content?: string };
const safeContent = typeof content === 'string' ? content.slice(0, 12000) : '';
if (!safeContent.trim()) {
return res.status(400).json({ error: 'bad_request', message: 'content is required' } as ApiError);
}
if (!takeQuickToolSlot(user.id)) {
return res.status(429).json({ error: 'rate_limit_exceeded', message: 'You have used Quick Tools 40 times today. Try again tomorrow.' } as ApiError);
}

try {
switch (action) {
case 'suggest_titles': {
const { titles } = await generateTitles(safeContent);
return res.status(200).json({ result: titles });
}
case 'generate_description': {
const { description } = await generateDescription(safeContent);
return res.status(200).json({ result: description });
}
case 'summarize_content': {
const { summary } = await summarizeContent(safeContent);
return res.status(200).json({ result: summary });
}
default:
return res.status(400).json({ error: 'bad_request', message: 'Unknown action. Use suggest_titles, generate_description, or summarize_content.' } as ApiError);
}
} catch (error) {
const { status, body } = classifyGeminiError(error, 'quick_tool');
return res.status(status).json(body as ApiError);
}
}

export function handleCapabilities(_req: express.Request, res: express.Response) {
const capabilities: CapabilitiesResponse = {
api_version: API_VERSION,
pillars: ['aiReadability', 'digitalAuthority',
'conversionReadiness', 'productDiscoverability', 'ragReadiness', 'localPresence'],
phase2_sub_scores: PHASE2_SUB_SCORES,
scoring_model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
};
return res.status(200).json(capabilities);
}
