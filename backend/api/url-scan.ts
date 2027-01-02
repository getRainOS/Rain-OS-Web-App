// api/url-scan.ts — Fetch a URL, score with Gemini + Cheerio HTML analysis.
import { usState } from '../services/planLimits';
import express from 'express';
import { pageBrandName } from '../services/pageBrand';
import { findUserByApiKey, incrementUsageAndSaveAnalysis } from '../services/dbService';
import { analyzeContent } from '../services/geminiService';
import { scanUrlForTechnicalSignals } from '../services/urlScanService';
import { checkLocalPage } from '../services/localPageCheck';
import { checkProductPage, fetchShopifyVariants } from '../services/productPageCheck';
import { runPageSpeed, isGoogleApiConfigured } from '../services/googleApisService';
import { classifyGeminiError } from '../services/geminiErrors';
import { blockedFromAnswers } from '../services/robotsCheck';
import type { ApiError } from '../types';
import { safeFetch } from '../services/safeFetch';

function getApiKey(req: express.Request): string | null {
  const h = req.headers.authorization;
  if (!h) return null;
  return (Array.isArray(h) ? h[0] : h)?.split(' ')[1] || null;
}

export function hasRichSchema(signals: Record<string, any>): boolean {
  return !!(
    (signals.hasProductSchema && signals.productSchemaHasPrice && signals.productSchemaHasAvailability) ||
    (signals.hasLocalBusinessSchema && signals.localBusinessSchemaHasAddress && signals.localBusinessSchemaHasPhone)
  );
}

export function applyTechnicalAdjustments(base: number, signals: Record<string, any>): number {
  let adj = 0;
  // Schema earns full credit only when it carries real facts (price and stock,
  // or address and phone). A bare tag earns half: controlled studies find
  // bare schema alone doesn't lift AI citations.
  // AI tools read the visible page text during retrieval and have not been
  // shown to use JSON-LD, so schema is a small bonus. The facts themselves are
  // judged from the visible text (figure density and source links).
  if (signals.hasSchemaMarkup) adj += 1;
  if (hasRichSchema(signals)) adj += 1;
  if (signals.hasFaqSchema) adj += 1; // evidence is correlation only
  if (signals.hasSemanticHtml) adj += 2;
  if (signals.hasMetaDescription) adj += 2;
  if (signals.hasCanonicalTag) adj += 1;
  if (signals.hasOpenGraphTags) adj += 1;
  // llms.txt: small credit only. Large studies find no link to AI search
  // citations; coding assistants do read it for developer docs.
  if (signals.hasLlmsTxt) adj += 1;
  if (signals.hasProperHeadingHierarchy) adj += 2;
  if (signals.hasViewportMeta) adj += 1;
  // Twitter / X cards only shape link previews: no score.
  if (signals.hasVisibleDate) adj += 1; // AI answers lean towards recently updated pages
  if (signals.isJsRendered) adj -= 8;
  if (!signals.hasMetaDescription) adj -= 3;
  if (!signals.hasSemanticHtml) adj -= 2;
  if (!signals.isIndexable) adj -= 5;
  if (signals.missingAltTextRatio > 0.5) adj -= 3;
  if (!signals.hasDescriptiveAnchors) adj -= 1;
  if (!signals.isWordCountSufficient) adj -= 2;
  return Math.max(0, Math.min(100, Math.round(base + adj)));
}

/**
 * Nudge the LLM-judged AI Readability pillar score based on live robots.txt
 * AI-crawler-access signals. Penalty-only, matching applyTechnicalAdjustments's
 * style: being blocked or missing the file costs points; being allowed or
 * simply not mentioned (robots.txt's opt-out default) is neutral, not a bonus.
 */
// Vibe coder checks, scored only in the vibe_coders lane. A canonical that names
// another page weakens AI Readability; a custom form handler weakens the overall.
// What a failed page load means for search and AI, in plain words. A page that
// returns an error is one Google may stop showing, so the owner needs to know why.
const SEARCH_CONSOLE_HINT = 'To see how Google views this page, open Google Search Console, go to Pages, and look under "Why pages aren\'t indexed".';

export function fetchFailureMessage(status: number): string {
  if (status === 401 || status === 403) {
    return `This page is blocked (HTTP ${status}). Google and AI tools can't read it. This is usually bot protection, a password, or a security setting. Check your hosting or security settings, and allow Googlebot. ${SEARCH_CONSOLE_HINT}`;
  }
  if (status === 404) {
    return `This page wasn't found (HTTP 404). Check the address, or whether the page was moved or deleted. Google drops pages that stay missing. ${SEARCH_CONSOLE_HINT}`;
  }
  if (status === 429) {
    return 'The site is limiting visits (HTTP 429). Try again in a few minutes.';
  }
  if (status >= 500) {
    return `The site had a server error (HTTP ${status}). Google slows down visits to sites that keep erroring. Check your hosting status, then try again. ${SEARCH_CONSOLE_HINT}`;
  }
  return `Server returned HTTP ${status}.`;
}

function vibeAdjustment(signals: Record<string, any>, target: 'overall' | 'aiReadability'): number {
  let adj = 0;
  if (signals.canonicalPointsElsewhere) adj -= target === 'aiReadability' ? 4 : 3;
  if (signals.hasCustomFormHandler && target === 'overall') adj -= 2;
  return adj;
}

function applyAiReadabilityAdjustment(base: number, signals: Record<string, any>): number {
  let adj = 0;
  if (!signals.hasRobotsTxt) adj -= 2;
  if (signals.isJsRendered) adj -= 8;
  // Only crawlers that feed AI answers count. Blocking training is a fair choice.
  const blocked = Array.isArray(signals.aiCrawlerAccess) ? blockedFromAnswers(signals.aiCrawlerAccess).length : 0;
  adj -= Math.min(blocked * 3, 12);
  return Math.max(0, Math.min(100, Math.round(base + adj)));
}

export default async function handler(req: express.Request, res: express.Response) {
  // ─── Auth & usage checks ──────────────────────────────────────────────────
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

  // ─── Input validation ─────────────────────────────────────────────────────
  const { url, industry, module, targetCity, targetState } = req.body as { url?: string; industry?: string; module?: string; targetCity?: string; targetState?: string };
  const analysisModule: 'general' | 'product_sellers' | 'developers' | 'local_business' | 'vibe_coders' =
    module === 'product_sellers' || module === 'developers' || module === 'local_business' || module === 'vibe_coders' ? module : 'general';
  if (!url) {
    return res.status(400).json({ error: 'bad_request', message: 'url is required' } as ApiError);
  }
  try {
    new URL(url);
  } catch {
    return res.status(400).json({
      error: 'bad_request',
      message: 'Invalid URL — must start with http:// or https://',
    } as ApiError);
  }

  try {
    // ─── Fetch the target URL with 15s timeout ──────────────────────────────
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15000);
    let rawHtml: string;
    try {
      const r = await safeFetch(url, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'RainOS-Scanner/1.0 (+https://getrainos.com)' },
      });
      clearTimeout(timeout);
      if (!r.ok) {
        return res.status(422).json({
          error: 'fetch_failed',
          message: fetchFailureMessage(r.status),
        } as ApiError);
      }
      rawHtml = await r.text();
    } catch (e: any) {
      clearTimeout(timeout);
      const msg = e?.name === 'AbortError'
        ? 'URL timed out (15s limit).'
        : `Could not reach URL: ${e?.message}`;
      return res.status(422).json({ error: 'fetch_failed', message: msg } as ApiError);
    }

    // ─── Cheerio technical analysis (zero API cost) ─────────────────────────
    const scan = await scanUrlForTechnicalSignals(rawHtml, url, analysisModule);
    // The brand name: what the user typed, or else what the page says it is
    // (shown with the result so it can be changed).
    const givenBrand = typeof req.body?.brand === 'string' ? req.body.brand.trim().slice(0, 120) || null : null;
    const brand = givenBrand || pageBrandName(rawHtml, url);

    if (!scan.extractedText || scan.extractedText.trim().length < 50) {
      if (scan.signals.builderCopy) {
        return res.status(422).json({
          error: 'builder_copy',
          message: `We couldn't read this page. ${scan.signals.builderCopy} can send AI crawlers a ready-made copy that our scanner doesn't get, so your page may be fine. To check your wording, paste the text into Check My Writing. This scan didn't use one of your analyses.`,
        } as ApiError);
      }
      if (scan.signals.isJsRendered) {
        return res.status(422).json({
          error: 'empty_page',
          message: "AI may see this page as empty. Its text only appears after JavaScript runs, and many AI crawlers don't run JavaScript. Fix this first, then scan again. This scan didn't use one of your analyses.",
        } as ApiError);
      }
      return res.status(422).json({
        error: 'insufficient_content',
        message: "We couldn't find enough text on this page to analyze. This usually means the content loads in after the page opens — which AI assistants can't see either. Try GitHub Code Check instead, which reads your site's actual code.",
      } as ApiError);
    }

    // ─── Gemini scoring on extracted text ────────────────────────────────────
    const gemini = await analyzeContent(scan.extractedText, industry || 'General / Other', analysisModule);

    // ─── Adjust score with technical signals ─────────────────────────────────
    const vibe = analysisModule === 'vibe_coders';
    const adjustedScore = Math.max(0, Math.min(100, applyTechnicalAdjustments(gemini.overallScore, scan.signals)
      + (vibe ? vibeAdjustment(scan.signals, 'overall') : 0)));
    const adjustedPillarScores = gemini.pillarScores
      ? {
          ...gemini.pillarScores,
          aiReadability: Math.max(0, Math.min(100, applyAiReadabilityAdjustment(gemini.pillarScores.aiReadability, scan.signals)
            + (vibe ? vibeAdjustment(scan.signals, 'aiReadability') : 0))),
        }
      : gemini.pillarScores;

    // ─── PageSpeed Insights — real Core Web Vitals (non-blocking) ───────────
    let pageSpeed = null;
    if (isGoogleApiConfigured()) {
      try {
        pageSpeed = await runPageSpeed(url, 'mobile');
      } catch (psErr) {
        console.warn('PageSpeed Insights failed (non-blocking):', (psErr as Error)?.message || psErr);
      }
    }

    // Product pages: exact checks of what AI shopping answers can read.
    const productPageCheck = analysisModule === 'product_sellers'
      ? checkProductPage(rawHtml, scan.detectedPlatform === 'shopify' ? await fetchShopifyVariants(url).catch(() => null) : null)
      : null;

    const result = {
      ...gemini,
      product_page_check: productPageCheck,
      overallScore: adjustedScore,
      pillarScores: adjustedPillarScores,
      // flat signals object — kept for isJsRendered check
      technical_signals: scan.signals,
      // Can AI reach and read the page: shown under AI Readability and kept
      // with the saved analysis.
      page_access: {
        isJsRendered: scan.signals.isJsRendered,
        hasRobotsTxt: scan.signals.hasRobotsTxt,
        aiCrawlerAccess: scan.signals.aiCrawlerAccess,
      },
      // display-ready signals array — rendered in the UI
      signals: scan.displaySignals,
      technical_recommendations: scan.recommendations,
      detected_platform: scan.detectedPlatform,
      url_scanned: url,
      scan_timestamp: new Date().toISOString(),
      // Real performance data from Google
      page_speed: pageSpeed,
      // Does the page clearly serve the city the user named? Read from the
      // page itself; not part of the score.
      local_page_check: (typeof targetCity === 'string' && targetCity.trim().length >= 2) || typeof targetState === 'string'
        ? checkLocalPage(rawHtml, typeof targetCity === 'string' ? targetCity : '', typeof targetState === 'string' ? targetState : null)
        : null,
    };

    // ─── Increment usage and save to history ─────────────────────────────────
    const saveResult = await incrementUsageAndSaveAnalysis(user.id, {
      url,
      overall_score: result.overallScore ?? null,
      ai_readability: result.pillarScores?.aiReadability ?? null,
      digital_authority: result.pillarScores?.digitalAuthority ?? null,
      conversion_readiness: result.pillarScores?.conversionReadiness ?? null,
      product_discoverability: result.pillarScores?.productDiscoverability ?? null,
      rag_readiness: result.pillarScores?.ragReadiness ?? null,
      local_presence: result.pillarScores?.localPresence ?? null,
      summary: result.summary ?? null,
      // The business or brand name, if given: monitoring tools use it as this site's name.
      result_json: { ...result, brand, brandFromPage: !givenBrand && !!brand, state: usState(req.body?.state) },
      lane: analysisModule,
    });
    const updated = saveResult.updatedUser;
    if (updated) res.setHeader('X-Usage-Info', JSON.stringify(updated.usage));

    const extra = { brand, brandFromPage: !givenBrand && !!brand, analysisId: saveResult.analysisId ?? null };
    return res.status(200).json({ success: true, data: { ...result, ...extra }, ...result, ...extra, raw: gemini });
  } catch (error) {
    const { status, body } = classifyGeminiError(error, 'url-scan');
    return res.status(status).json(body as ApiError);
  }
}
