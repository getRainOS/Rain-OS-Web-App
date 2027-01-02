import { EngineError } from './engines/engineError';
import { engineLabel, availableEngines } from './engines';
import { askEngine } from './engines/run';
import { generateContentWithRetry } from './geminiRetry';
// services/brandVisibilityService.ts — rain OS AI Brand Visibility Checker
// Uses Gemini with Google Search grounding to check how AI engines see a brand.
import { recordGroundedCall } from './groundingUsage';
import {
  GoogleGenerativeAI,
  FinishReason,
  type GenerativeModel,
  type GenerateContentRequest,
  type Tool,
  type GroundingChunk,
} from '@google/generative-ai';
import { resolveSourceDomain } from './groundingSources';
import { brandInText, tokenizeBrand } from './brandMatch';
import { extractDomain, findCitedSourceIndex } from './citationCheckService';
import { matchableDomain } from './sharedPlatforms';
import { splitSentences, buildAnswerExcerpt } from './textExcerpt';

const API_KEY = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

interface GoogleSearchTool {
  googleSearch: Record<string, never>;
}
type GroundedTool = Tool | GoogleSearchTool;

interface GroundingSupportSegment {
  text?: string;
  startIndex?: number;
  endIndex?: number;
}
interface GroundingSupport {
  segment?: GroundingSupportSegment;
  groundingChunkIndices?: number[];
  confidenceScores?: number[];
}
interface CandidateGroundingMetadata {
  groundingChunks?: GroundingChunk[];
  groundingChuncks?: GroundingChunk[];
  groundingSupports?: GroundingSupport[];
  groundingSupport?: GroundingSupport[];
}
interface CandidateWithGrounding {
  groundingMetadata?: CandidateGroundingMetadata;
  finishReason?: FinishReason;
}

/**
 * Thrown when the grounded call's candidate finished for any reason other
 * than STOP (e.g. RECITATION, SAFETY, MAX_TOKENS) — the answer is partial
 * or policy-truncated and must not be evaluated as a normal check.
 */
export class GenerationIncompleteError extends Error {
  constructor(public finishReason: FinishReason) {
    super(`Gemini generation did not complete normally (finishReason=${finishReason})`);
    this.name = 'GenerationIncompleteError';
  }
}

export interface BrandVisibilitySource {
  title: string;
  url: string;
  domain: string;
  snippet: string;
}

export type VisibilityMentionStatus = 'mentioned' | 'not_mentioned';
export type VisibilitySentiment = 'positive' | 'neutral' | 'negative' | 'not_applicable';

export interface BrandVisibilityResult {
  brand: string;
  topic: string;
  url: string | null;
  mentionStatus: VisibilityMentionStatus;
  mentionCount: number;
  cited: boolean;
  citedSourceIndex: number | null;
  sentiment: VisibilitySentiment;
  sentimentExplanation: string;
  answerExcerpt: string;
  sources: BrandVisibilitySource[];
  competitors: string[];
  recommendations: string[];
  summary: string;
  notMentionedHint: string | null;
  siteShared?: boolean;     // the site given is a page on a shared platform, so cited cannot be judged
}

interface SentimentJson {
  sentiment?: string;
  explanation?: string;
}

// Isolates the (at most 3) sentences that mention the brand, so the
// sentiment call only ever sees a small, real quote — never the full answer.
export function extractMentionSentences(brand: string, text: string): string[] {
  return splitSentences(text)
    .filter(s => brandInText(brand, s))
    .slice(0, 3);
}

/**
 * Build a plain-English summary from facts we actually have — no LLM guess.
 * Only ever references the deterministic mention/citation facts and real
 * competitor domains from the grounding sources.
 */
export function buildSummary(
  brand: string,
  mentioned: boolean,
  cited: boolean,
  competitors: string[],
  engineName = 'Gemini'
): string {
  const leaders = competitors.slice(0, 3).join(', ');
  if (mentioned && cited) {
    return `${engineName} mentioned ${brand} in its answer, and your site is among the sources it cited.`;
  }
  if (mentioned) {
    return `${engineName} mentioned ${brand} in its answer for this topic.`;
  }
  if (cited) {
    return `${engineName} didn't mention ${brand} by name, but your site is among the sources it cited.`;
  }
  return `${engineName} did not mention ${brand}${leaders ? ` — it favored ${leaders} instead` : ''} when answering this topic.`;
}

// Generic/corporate-suffix words that are never worth surfacing as "the
// brand name that actually matched" — a hint naming "Coffee" or "Inc" would
// be useless even if that word happens to appear in the answer too.
const GENERIC_HINT_WORDS = new Set([
  'coffee', 'inc', 'co', 'company', 'software', 'app', 'llc', 'ltd', 'corp',
  'corporation', 'group', 'store', 'shop', 'bank', 'airlines', 'insurance',
  'technologies', 'tech', 'solutions', 'systems', 'the', 'and', 'of',
]);
const MIN_HINT_TOKEN_LENGTH = 3;

/**
 * When the full brand name wasn't matched, check whether a more distinctive
 * single word from it was — e.g. the user entered "Starbucks coffee" but
 * the answer only ever says "Starbucks". Never loosens the real match: this
 * only ever produces a hint string for the UI, shown alongside an honest
 * "not mentioned" result, never changes mentionStatus itself. Only
 * meaningful for multi-word brand names — a single-word name has no
 * "simpler version" to suggest.
 */
export function buildNotMentionedHint(brand: string, answerText: string): string | null {
  const tokens = tokenizeBrand(brand);
  if (tokens.length <= 1) return null;

  const candidates = tokens.filter(
    t => t.length >= MIN_HINT_TOKEN_LENGTH && !GENERIC_HINT_WORDS.has(t.toLowerCase())
  );
  const matching = candidates.filter(t => brandInText(t, answerText));
  if (matching.length === 0) return null;

  const longest = matching.reduce((a, b) => (b.length > a.length ? b : a));
  return `"${longest}" appears in the answer — try searching with just that name instead of the fuller version.`;
}

/**
 * Deterministic next-step advice built only from facts this check already
 * produced — no extra LLM call, same "no guessing" rule as buildSummary().
 * Mirrors shareOfVoiceService's version so the two tools give consistent
 * advice for the same underlying situation (not mentioned, not cited,
 * negative sentiment).
 */
export function buildRecommendations(
  mentioned: boolean,
  cited: boolean,
  sentiment: VisibilitySentiment,
  competitors: string[],
  hasUrl: boolean,
  engineName = 'Gemini'
): string[] {
  const recs: string[] = [];

  if (!mentioned) {
    recs.push(
      `${engineName} did not mention your brand by name for this topic. Run this page through Check My Writing to strengthen the AI-readable signals that get a brand named directly in an answer.`
    );
  }

  if (!hasUrl) {
    recs.push(
      "Add your website URL next time you run this check — without it, we can only tell you whether you're mentioned by name, not whether your domain is among the cited sources."
    );
  } else if (!cited && competitors.length > 0) {
    recs.push(
      `${competitors[0]} was cited as a source instead of you. Scan your page with Check a Web Page — missing schema markup or weak page structure is the most common reason Google's grounded search skips a page in favor of a competitor's.`
    );
  } else if (cited) {
    recs.push(
      'Your site is already among the cited sources for this topic — re-run this check periodically to catch a new competitor before they displace you.'
    );
  }

  if (mentioned && sentiment === 'negative') {
    recs.push(
      'The tone toward your brand in this answer is negative. Check the quoted sentences above for the specific complaint, and address it directly in your own published content so future grounded searches surface your side too.'
    );
  }

  return recs;
}

export async function runBrandVisibilityCheck(
  brand: string,
  topic: string,
  url: string | null = null,
  engine: string = 'gemini',
  location: { country?: string; state?: string | null } = {}
): Promise<BrandVisibilityResult> {
  if (!API_KEY) throw new Error('GEMINI_API_KEY environment variable is not set');

  const trimmedBrand = brand.trim();
  const trimmedTopic = topic.trim();

  const client = new GoogleGenerativeAI(API_KEY);

  const groundedPrompt =
    `A user is searching for information about: "${trimmedTopic}".\n\n` +
    `Provide a helpful, comprehensive answer that mentions specific brands, products, tools, or companies ` +
    `that are relevant. Be specific — name actual products and brands rather than staying generic. ` +
    `Answer as you would for a real user researching this topic.`;

  const engineName = engine === 'gemini' ? 'Gemini' : engineLabel(engine);
  let answerText = '';
  let sources: BrandVisibilitySource[] = [];
  if (engine !== 'gemini') {
    // ChatGPT, AI Overviews, Perplexity, … answer the same question; the
    // mention, citation and sentiment reading below is the same for all.
    const a = await askEngine(engine, groundedPrompt, { searchQuery: trimmedTopic, ...location });
    if (!a.shown) throw new EngineError(`${engineName} gave no AI answer for this topic, so there was nothing to check. Try a more specific question.`, 422, 'no_ai_answer');
    answerText = a.text;
    sources = a.sources.map(src => ({ ...src }));
  } else {
    // ─── Step 1: Grounded query — ask about the topic as a user would ─────────
    const groundedTools: GroundedTool[] = [{ googleSearch: {} }];
    const groundedModel: GenerativeModel = client.getGenerativeModel({
      model: MODEL,
      tools: groundedTools as Tool[],
    });

    const groundedRequest: GenerateContentRequest = {
      contents: [{ role: 'user', parts: [{ text: groundedPrompt }] }],
      generationConfig: {
        temperature: 0.2,
        // Long enough for a full answer; 1,024 cut answers short (finishReason=MAX_TOKENS).
        maxOutputTokens: 4096,
      },
    };
    const groundedResult = await generateContentWithRetry(groundedModel, groundedRequest, { timeoutMs: 60000 });
    recordGroundedCall('brand_sentiment');

    answerText = groundedResult.response.text();
    const candidate = (groundedResult.response.candidates?.[0] || {}) as CandidateWithGrounding;

    // A candidate that didn't finish with STOP (e.g. RECITATION, SAFETY,
    // MAX_TOKENS) produced a partial or policy-truncated answer — evaluating
    // it as a normal check would risk a false "not mentioned". Bail out
    // before any mention/source/sentiment processing.
    if (candidate.finishReason && candidate.finishReason !== FinishReason.STOP) {
      console.error(`[gemini-finish-reason] brand-visibility finishReason=${candidate.finishReason} brand="${trimmedBrand}" topic="${trimmedTopic}"`);
      throw new GenerationIncompleteError(candidate.finishReason);
    }

    const groundingMetadata = candidate.groundingMetadata || {};
    const chunks: GroundingChunk[] =
      groundingMetadata.groundingChunks || groundingMetadata.groundingChuncks || [];
    const supports: GroundingSupport[] =
      groundingMetadata.groundingSupports || groundingMetadata.groundingSupport || [];

    // ─── Build sources from grounding chunks ─────────────────────────────────
    const seen = new Set<string>();
    sources = [];
    for (const chunk of chunks) {
      const web = chunk.web;
      const rawUrl = web?.uri || '';
      if (!rawUrl || seen.has(rawUrl)) continue;
      seen.add(rawUrl);
      const domain = resolveSourceDomain(web?.title, rawUrl);
      sources.push({ title: web?.title || domain, url: rawUrl, domain, snippet: '' });
    }

    for (const support of supports) {
      const segmentText = support.segment?.text || '';
      if (!segmentText) continue;
      for (const idx of (support.groundingChunkIndices || [])) {
        if (sources[idx] && !sources[idx].snippet) {
          sources[idx].snippet = segmentText.slice(0, 240);
        }
      }
    }
  }

  // ─── Deterministic mention + citation checks ───────────────────────────────
  // "Mentioned" = the brand's name literally appears in the answer text.
  // "Cited" = the user's own domain shows up among the sources Gemini
  // grounded on. These are two different signals — a domain match in the
  // sources counts as a citation, not as a text mention.
  const mentionSentences = extractMentionSentences(trimmedBrand, answerText);
  const mentionCount = mentionSentences.length;
  const mentioned = mentionCount > 0;
  const mentionStatus: VisibilityMentionStatus = mentioned ? 'mentioned' : 'not_mentioned';
  const notMentionedHint = mentioned ? null : buildNotMentionedHint(trimmedBrand, answerText);

  const userDomain = url ? extractDomain(url) : null;
  const matchIdx = findCitedSourceIndex(sources, userDomain);
  const citedSourceIndex: number | null = matchIdx >= 0 ? matchIdx : null;
  const cited = citedSourceIndex !== null;

  const competitors = Array.from(new Set(
    sources
      .filter((_, i) => i !== citedSourceIndex)
      .map(s => s.domain)
  )).slice(0, 6);

  // ─── Step 2: Sentiment call — only when the brand was actually mentioned ──
  // Skipped entirely when the mention count is 0 (nothing to classify).
  // When it runs, it only sees the up-to-3 quoted sentences that mention
  // the brand — never the full answer or any score/ranking prompt.
  let sentiment: VisibilitySentiment = 'not_applicable';
  let sentimentExplanation = '';

  if (mentioned) {
    const sentimentModel: GenerativeModel = client.getGenerativeModel({ model: MODEL });

    const sentimentPrompt = [
      `Here are the only sentence(s) that mention "${trimmedBrand}" in an AI-generated answer:`,
      ``,
      ...mentionSentences.map((s, i) => `${i + 1}. "${s}"`),
      ``,
      `Classify the tone toward "${trimmedBrand}" in these sentences only. Return a single JSON object:`,
      `{ "sentiment": "positive" | "neutral" | "negative", "explanation": "one short sentence" }`,
      ``,
      `Base your answer only on the quoted sentences above. Respond with valid JSON only, no markdown fences.`,
    ].join('\n');

    const sentimentRequest: GenerateContentRequest = {
      contents: [{ role: 'user', parts: [{ text: sentimentPrompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 200,
        responseMimeType: 'application/json',
      },
    };
    const sentimentResult = await generateContentWithRetry(sentimentModel, sentimentRequest);
    const raw = sentimentResult.response.text();
    try {
      const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim()) as SentimentJson;
      sentiment =
        parsed.sentiment === 'positive' ? 'positive'
        : parsed.sentiment === 'negative' ? 'negative'
        : 'neutral';
      sentimentExplanation = typeof parsed.explanation === 'string' ? parsed.explanation : '';
    } catch {
      console.error('Brand sentiment parse error:', raw.slice(0, 300));
      sentiment = 'neutral';
      sentimentExplanation = '';
    }
  }

  return {
    brand: trimmedBrand,
    topic: trimmedTopic,
    url,
    mentionStatus,
    mentionCount,
    cited,
    citedSourceIndex,
    sentiment,
    sentimentExplanation,
    answerExcerpt: buildAnswerExcerpt(answerText),
    sources,
    competitors,
    recommendations: buildRecommendations(mentioned, cited, sentiment, competitors, !!matchableDomain(userDomain), engineName),
    siteShared: !!userDomain && !matchableDomain(userDomain),
    summary: buildSummary(trimmedBrand, mentioned, cited, competitors, engineName),
    notMentionedHint,
  };
}

// Runs the check on every AI engine that is switched on. Engines that fail are
// left out, and the check only fails when none of them answers. `primary` is the
// Gemini answer when there is one, otherwise the first engine that answered.
export async function runBrandVisibilityAcrossEngines(
  brand: string,
  topic: string,
  url: string | null,
  location: { country?: string; state?: string | null } = {}
): Promise<{ primary: { engine: string; result: BrandVisibilityResult }; perEngine: { engine: string; result: BrandVisibilityResult }[] }> {
  const engines = availableEngines().map(e => e.id);
  // One engine at a time: running them together overloads the engines' concurrency limits.
  const perEngine: { engine: string; result: BrandVisibilityResult }[] = [];
  const failures: unknown[] = [];
  for (const engine of engines) {
    try {
      const result = await runBrandVisibilityCheck(brand, topic, url, engine, location);
      perEngine.push({ engine, result });
    } catch (err) {
      failures.push(err);
    }
  }
  if (!perEngine.length) throw failures[0] ?? new Error('No AI engine is available for this check.');
  const primary = perEngine.find(p => p.engine === 'gemini') ?? perEngine[0];
  return { primary, perEngine };
}
