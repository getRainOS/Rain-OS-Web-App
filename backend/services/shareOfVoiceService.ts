import { askEngine } from './engines/run';
import { engineLabel, availableEngines } from './engines';
import { EngineError } from './engines/engineError';
import { generateContentWithRetry } from './geminiRetry';
// services/shareOfVoiceService.ts — rain OS AI Share of Voice
// Runs 3 prompt phrasings through Google Search-grounded Gemini
// answering behaviour and measures brand visibility across each.
import { recordGroundedCall } from './groundingUsage';
import {
  GoogleGenerativeAI,
  type GenerativeModel,
  type GenerateContentRequest,
  type Tool,
  type GroundingChunk,
} from '@google/generative-ai';
import { resolveSourceDomain } from './groundingSources';
import { brandInText, brandIndex, tokenizeBrand } from './brandMatch';
import { extractDomain, isSameDomain } from './citationCheckService';
import { matchableDomain } from './sharedPlatforms';
import { buildAnswerExcerpt } from './textExcerpt';

const API_KEY = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
const MODEL   = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

/* ── Grounding helpers ────────────────────────────────────────────────────── */
interface GoogleSearchTool { googleSearch: Record<string, never>; }
type GroundedTool = Tool | GoogleSearchTool;

interface CandidateGroundingMetadata {
  groundingChunks?: GroundingChunk[];
  groundingChuncks?: GroundingChunk[];
}
interface CandidateWithGrounding { groundingMetadata?: CandidateGroundingMetadata; }

/* ── Public types ─────────────────────────────────────────────────────────── */
export interface SovSource {
  title: string;
  url:   string;
  domain: string;
}

export interface ModelResult {
  modelLabel: string;            // e.g. "Informational question"
  modelKey:   string;            // "gemini" | "chatgpt_style" | "perplexity_style"
  promptStyle: string;           // human-readable query style used
  mentioned:   boolean;          // brand found in this prompt's answer text
  answerExcerpt: string;
  sources:     SovSource[];
  answerText?: string;           // full answer, used for counting; not stored
  shown?: boolean;               // other engines: whether it gave an AI answer at all; not stored
}

// One brand's standing across the answers: how many answers named it, its
// share of all brand mentions, and its average rank within those answers.
export interface BrandShare {
  brand: string;
  isYou: boolean;
  mentions: number;
  sharePercent: number;
  avgPosition: number | null;
}

export interface SovResult {
  engine?: string;
  brand:   string;
  topic:   string;
  url:     string | null;
  mentionedCount: number;          // how many of the 3 prompts mentioned the brand
  modelResults:   ModelResult[];
  domainCitedCount:   number | null;  // N — sources (across all 3 prompts) matching the user's domain; null without a url
  domainSourceCount:  number | null;  // M — total sources across all 3 prompts; null without a url
  domainSharePercent: number | null;  // round(N/M*100); null without a url or when M is 0
  competitors: string[];              // source domains, ranked by frequency across the 3 prompts
  recommendations: string[];          // deterministic next-step advice — see buildRecommendations()
  summary:     string;
  siteShared?: boolean;               // the site given is a page on a shared platform
  brandShares: BrandShare[];          // you + competitors, most mentioned first
  sharePercent: number | null;        // your share of all brand mentions; null without competitors to compare
  competitorsFrom: 'you' | 'detected' | 'none';
}

function extractSources(chunks: GroundingChunk[]): SovSource[] {
  const seen = new Set<string>();
  const sources: SovSource[] = [];
  for (const c of chunks) {
    const rawUrl = c.web?.uri || '';
    if (!rawUrl || seen.has(rawUrl)) continue;
    seen.add(rawUrl);
    const domain = resolveSourceDomain(c.web?.title, rawUrl);
    sources.push({ title: c.web?.title || domain, url: rawUrl, domain });
  }
  return sources;
}

/**
 * Rank source domains by how often they appear across all 3 prompts'
 * source lists (counting each prompt's sources once each, not deduped
 * across prompts — a domain cited by all 3 prompts ranks above one cited
 * by just 1). Excludes the user's own domain, if given.
 */
export function rankCompetitorDomains(
  modelResults: Array<{ sources: SovSource[] }>,
  userDomain: string | null,
  limit = 8
): string[] {
  const counts = new Map<string, number>();
  for (const m of modelResults) {
    for (const s of m.sources) {
      if (userDomain && isSameDomain(s.domain, userDomain)) continue;
      counts.set(s.domain, (counts.get(s.domain) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([domain]) => domain);
}

export function countMentioned(modelResults: Array<{ mentioned: boolean }>): number {
  return modelResults.filter(m => m.mentioned).length;
}

export interface DomainShare {
  domainCitedCount: number | null;
  domainSourceCount: number | null;
  domainSharePercent: number | null;
}

/**
 * How many of the given sources are the user's own domain, using the same
 * domain matching as Citation Monitor. Only meaningful when a URL was
 * given — all three fields are null without one. Guarded against dividing
 * by zero when there are no sources at all.
 */
export function computeDomainShare(sources: SovSource[], userDomain: string | null): DomainShare {
  if (!userDomain) {
    return { domainCitedCount: null, domainSourceCount: null, domainSharePercent: null };
  }
  const domainSourceCount = sources.length;
  const domainCitedCount = sources.filter(s => isSameDomain(s.domain, userDomain)).length;
  const domainSharePercent = domainSourceCount > 0 ? Math.round((domainCitedCount / domainSourceCount) * 100) : 0;
  return { domainCitedCount, domainSourceCount, domainSharePercent };
}

const squashBrand = (b: string) => tokenizeBrand(b).join('').toLowerCase();

/**
 * Share of Voice the way the industry defines it: each brand's mentions
 * divided by all tracked brands' mentions, counted per answer (a brand named
 * in an answer counts once for that answer). Position is the brand's rank
 * among the tracked brands an answer names, by order of first mention.
 */
export function computeBrandShares(you: string, competitors: string[], answers: string[]): BrandShare[] {
  const youKey = squashBrand(you);
  const seen = new Set([youKey]);
  const brands = [you];
  for (const c of competitors) {
    const k = squashBrand(c);
    if (k && !seen.has(k)) { seen.add(k); brands.push(c.trim()); }
  }
  const mentions = brands.map(() => 0);
  const ranks: number[][] = brands.map(() => []);
  for (const text of answers) {
    const found = brands
      .map((b, i) => ({ i, at: brandIndex(b, text) }))
      .filter(f => f.at >= 0)
      .sort((a, b) => a.at - b.at);
    found.forEach((f, r) => { mentions[f.i] += 1; ranks[f.i].push(r + 1); });
  }
  const total = mentions.reduce((a, b) => a + b, 0);
  return brands
    .map((brand, i) => ({
      brand,
      isYou: i === 0,
      mentions: mentions[i],
      sharePercent: total > 0 ? Math.round((mentions[i] / total) * 100) : 0,
      avgPosition: ranks[i].length ? Math.round((ranks[i].reduce((a, b) => a + b, 0) / ranks[i].length) * 10) / 10 : null,
    }))
    .sort((a, b) => b.mentions - a.mentions || Number(b.isYou) - Number(a.isYou));
}

// Reads the brand list from the detection call: a JSON array of names.
export function parseBrandList(raw: string, you: string, max = 6): string[] {
  let arr: unknown;
  try { arr = JSON.parse(raw.trim().replace(/^```(?:json)?|```$/g, '')); } catch { return []; }
  if (!Array.isArray(arr)) return [];
  const youKey = squashBrand(you);
  const seen = new Set<string>([youKey]);
  const out: string[] = [];
  for (const v of arr) {
    const name = typeof v === 'string' ? v.trim() : typeof (v as any)?.name === 'string' ? (v as any).name.trim() : '';
    const k = squashBrand(name);
    if (name.length < 2 || name.length > 60 || !k || seen.has(k)) continue;
    seen.add(k);
    out.push(name);
    if (out.length >= max) break;
  }
  return out;
}

// When the user names no competitors, one small extra call lists the brands
// the answers actually recommend. Failure just means no comparison.
async function detectCompetitors(client: GoogleGenerativeAI, you: string, answers: string[]): Promise<string[]> {
  try {
    const model = client.getGenerativeModel({ model: MODEL });
    const prompt = [
      'Below are AI answers. List the distinct brands, companies or named products they recommend or mention, most prominent first.',
      'Only proper names that appear in the text. No generic categories, no websites that are only cited as sources.',
      'Return a JSON array of strings, at most 8.',
      ...answers.map((a, i) => `--- Answer ${i + 1} ---\n${a.slice(0, 6000)}`),
    ].join('\n\n');
    const res = await generateContentWithRetry(model, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 512, responseMimeType: 'application/json', thinkingConfig: { thinkingBudget: 0 } } as any,
    });
    return parseBrandList(res.response.text(), you);
  } catch (err) {
    console.error('Who AI Recommends competitor detection failed:', err);
    return [];
  }
}

/**
 * Build a plain-English summary from facts we actually have — no LLM guess.
 */
export function buildSummary(
  brand: string,
  topic: string,
  mentionedCount: number,
  domainSharePercent: number | null,
  domainCitedCount: number | null,
  domainSourceCount: number | null,
  engineName = 'Gemini',
  total = 3
): string {
  const phrasings = total === 1 ? 'the search' : `${total} query phrasings`;
  const mentionPart =
    mentionedCount === 0
      ? `${brand} was not mentioned in ${total === 1 ? 'the answer to' : `any of the ${phrasings} for`} "${topic}"`
      : mentionedCount === total
      ? `${brand} was mentioned in ${total === 1 ? 'the answer to' : `all ${phrasings} for`} "${topic}"`
      : `${brand} was mentioned in ${mentionedCount} of ${phrasings} for "${topic}"`;

  if (domainSharePercent === null || domainSourceCount === null || domainCitedCount === null) {
    return `${mentionPart}.`;
  }
  if (domainSourceCount === 0) {
    return `${mentionPart}. ${engineName} returned no ${engineName === 'Gemini' ? 'grounded ' : ''}sources${total === 1 ? '' : ` across the ${total} prompts`}.`;
  }
  return `${mentionPart}. Your domain is ${domainCitedCount} of ${domainSourceCount} cited sources (${domainSharePercent}%).`;
}

/**
 * Deterministic next-step advice built only from facts this check already
 * produced — no extra LLM call, same "no guessing" rule as buildSummary().
 * Each string names a concrete cause and, where relevant, which rain OS
 * tool addresses it, so a low share never dead-ends with just a number.
 */
export function buildRecommendations(
  mentionedCount: number,
  domainSharePercent: number | null,
  domainCitedCount: number | null,
  competitors: string[],
  hasUrl: boolean,
  engineName = 'Gemini'
): string[] {
  const recs: string[] = [];

  if (mentionedCount === 0) {
    recs.push(
      `${engineName} never named your brand in its answers. Run this page through Check My Writing to strengthen the AI-readable signals (clear headings, direct answers, structured facts) that get a brand mentioned by name.`
    );
  }

  if (!hasUrl) {
    recs.push(
      'Add your website URL next time you run this check — without it, we can only tell you whether you were mentioned by name, not whether your domain is actually among the cited sources.'
    );
  } else if (domainSharePercent !== null && domainCitedCount === 0 && competitors.length > 0) {
    recs.push(
      `Your domain wasn't cited at all, while ${competitors[0]} was. Scan the page you want cited with Check a Web Page — missing schema markup or weak page structure is the most common reason Google's grounded search skips a page in favor of a competitor's.`
    );
  } else if (domainSharePercent !== null && domainSharePercent > 0 && domainSharePercent < 50 && competitors.length > 0) {
    recs.push(
      `${competitors[0]} is cited more often than you for this topic. Run both pages through Check a Web Page to see which structural signals it has that yours doesn't.`
    );
  } else if (domainSharePercent !== null && domainSharePercent >= 50) {
    recs.push(
      "You're already the leading cited source for this topic — re-run this check periodically to catch a new competitor before they close the gap."
    );
  }

  return recs;
}

/* ─────────────────────────────────────────────────────────────────────────── *
 *  Core runner — executes one grounded prompt, returns structured result      *
 * ─────────────────────────────────────────────────────────────────────────── */
async function runOneModel(
  client: GoogleGenerativeAI,
  brand: string,
  modelConfig: {
    modelLabel: string;
    modelKey:   string;
    promptStyle: string;
    userPrompt:  string;
  }
): Promise<ModelResult> {
  const { modelLabel, modelKey, promptStyle, userPrompt } = modelConfig;

  const tools: GroundedTool[]   = [{ googleSearch: {} }];
  const gModel: GenerativeModel = client.getGenerativeModel({ model: MODEL, tools: tools as Tool[] });
  const req: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
  };
  const res = await generateContentWithRetry(gModel, req, { timeoutMs: 60000 });
  recordGroundedCall('share_of_voice');
  const answerText = res.response.text();
  const cand = (res.response.candidates?.[0] || {}) as CandidateWithGrounding;
  const gm   = cand.groundingMetadata || {};
  const chunks: GroundingChunk[] = gm.groundingChunks || gm.groundingChuncks || [];
  const sources = extractSources(chunks);

  return {
    modelLabel,
    modelKey,
    promptStyle,
    mentioned: brandInText(brand, answerText),
    answerExcerpt: buildAnswerExcerpt(answerText),
    sources: sources.slice(0, 6),
    answerText,
  };
}

// One phrasing on a non-Gemini engine, read exactly like runOneModel.
async function runOneEngine(
  engine: string,
  brand: string,
  topic: string,
  modelConfig: { modelLabel: string; modelKey: string; promptStyle: string; userPrompt: string },
  location: { country?: string; state?: string | null }
): Promise<ModelResult> {
  const a = await askEngine(engine, modelConfig.userPrompt, { searchQuery: topic, ...location });
  return {
    modelLabel: modelConfig.modelLabel,
    modelKey: modelConfig.modelKey,
    promptStyle: modelConfig.promptStyle,
    mentioned: brandInText(brand, a.text),
    answerExcerpt: buildAnswerExcerpt(a.text),
    sources: a.sources.slice(0, 6) as any,
    answerText: a.text,
    shown: a.shown,
  };
}

/* ─────────────────────────────────────────────────────────────────────────── *
 *  Main export                                                                 *
 * ─────────────────────────────────────────────────────────────────────────── */
export async function runShareOfVoice(
  brand: string,
  topic: string,
  url:   string | null = null,
  rivalBrands: string[] = [],
  engine: string = 'gemini',
  location: { country?: string; state?: string | null } = {}
): Promise<SovResult> {
  if (!API_KEY) throw new Error('GEMINI_API_KEY environment variable is not set');

  const client = new GoogleGenerativeAI(API_KEY);
  const b = brand.trim();
  const t = topic.trim();
  const siteDomain = url ? extractDomain(url) : null;
  // On a shared platform (facebook.com, yelp.com...) a domain match says nothing
  // about whose page it was, so domain share is not computed.
  const userDomain = matchableDomain(siteDomain);

  const modelConfigs = [
    {
      modelLabel:  'Informational question',
      modelKey:    'gemini',
      promptStyle: '"What are the best tools for…?"',
      userPrompt:  `What are the best tools, products, or services for: "${t}"? Name specific brands and products, not generic categories. Be specific and helpful.`,
    },
    {
      modelLabel:  'Conversational request',
      modelKey:    'chatgpt_style',
      promptStyle: '"I need help with… what do you recommend?"',
      userPrompt:  `I need help with "${t}". What would you personally recommend? Give me your top picks with reasons, naming specific products or companies.`,
    },
    {
      modelLabel:  'Research comparison',
      modelKey:    'perplexity_style',
      promptStyle: '"Compare the top solutions for… with sources"',
      userPrompt:  `Research and compare the leading solutions for "${t}". Which brands or tools dominate this space? Include any notable mentions, market leaders, and emerging players.`,
    },
  ];

  // Gemini: all 3 grounded prompts in parallel, one call each. Other
  // engines get the same 3 phrasings, except Google AI Overviews, which
  // answers a search rather than a chat prompt and so gets the topic once.
  const engineName = engine === 'gemini' ? 'Gemini' : engineLabel(engine);
  const configs = engine === 'ai_overviews'
    ? [{ modelLabel: 'Google search', modelKey: engine, promptStyle: `"${t}"`, userPrompt: t }]
    : modelConfigs;
  const modelResults = await Promise.all(
    configs.map(cfg => (engine === 'gemini' ? runOneModel(client, b, cfg) : runOneEngine(engine, b, t, cfg, location)))
  );
  if (engine !== 'gemini' && modelResults.every(m => m.shown === false)) {
    throw new EngineError(`${engineName} gave no AI answer for this topic, so there was nothing to measure. Try a more specific question.`, 422, 'no_ai_answer');
  }
  for (const m of modelResults) delete m.shown;

  const mentionedCount = countMentioned(modelResults);

  const answers = modelResults.map(m => m.answerText || '');
  const named = rivalBrands.map(c => c.trim()).filter(Boolean);
  const rivals = named.length ? named : await detectCompetitors(client, b, answers);
  const brandShares = computeBrandShares(b, rivals, answers);
  const totalMentions = brandShares.reduce((a, s) => a + s.mentions, 0);
  const sharePercent = rivals.length && totalMentions > 0 ? brandShares.find(s => s.isYou)!.sharePercent : rivals.length ? 0 : null;
  for (const m of modelResults) delete m.answerText;

  // Domain share across all sources cited by the 3 prompts combined.
  const allSources = modelResults.flatMap(m => m.sources);
  const { domainCitedCount, domainSourceCount, domainSharePercent } = computeDomainShare(allSources, userDomain);

  const competitors = rankCompetitorDomains(modelResults, userDomain);
  const recommendations = buildRecommendations(mentionedCount, domainSharePercent, domainCitedCount, competitors, !!userDomain, engineName);

  return {
    brand: b,
    topic: t,
    url,
    mentionedCount,
    modelResults,
    domainCitedCount,
    domainSourceCount,
    domainSharePercent,
    siteShared: !!siteDomain && !userDomain,
    competitors,
    recommendations,
    brandShares: rivals.length ? brandShares : [],
    sharePercent,
    competitorsFrom: named.length ? 'you' : rivals.length ? 'detected' : 'none',
    summary: buildSummary(b, t, mentionedCount, domainSharePercent, domainCitedCount, domainSourceCount, engineName, modelResults.length),
    engine,
  };
}

// Runs Share of Voice on every AI engine that is switched on. Engines that fail
// are left out, and the check only fails when none of them answers. `primary` is
// the Gemini answer when there is one, otherwise the first engine that answered.
export async function runShareOfVoiceAcrossEngines(
  brand: string,
  topic: string,
  url: string | null,
  rivals: string[],
  location: { country?: string; state?: string | null } = {}
): Promise<{ primary: { engine: string; result: SovResult }; perEngine: { engine: string; result: SovResult }[] }> {
  const engines = availableEngines().map(e => e.id);
  // One engine at a time: running them together overloads the engines' concurrency limits.
  const perEngine: { engine: string; result: SovResult }[] = [];
  const failures: unknown[] = [];
  for (const engine of engines) {
    try {
      const result = await runShareOfVoice(brand, topic, url, rivals, engine, location);
      perEngine.push({ engine, result });
    } catch (err) {
      failures.push(err);
    }
  }
  if (!perEngine.length) throw failures[0] ?? new Error('No AI engine is available for this check.');
  const primary = perEngine.find(p => p.engine === 'gemini') ?? perEngine[0];
  return { primary, perEngine };
}
