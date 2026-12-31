// services/urlScanService.ts — Cheerio HTML analysis. Zero API cost.
import * as cheerio from 'cheerio';
import { allowRules, blockedFromAnswers, checkAllCrawlers, type CrawlerStatus } from './robotsCheck';
import { safeFetch } from './safeFetch';

export type DetectedPlatform = 'wordpress' | 'shopify' | 'wix' | 'squarespace' | 'custom';

/**
 * Detect the site builder/CMS from fingerprints already present in the HTML
 * we fetched to scan the page — no extra request. Lets remediation guidance
 * point to the right editor instead of making the user self-identify their
 * platform from a dropdown. 'custom' covers everything else: hand-built
 * sites, less common platforms, or a platform whose fingerprint changed.
 */
export function detectPlatform(html: string): DetectedPlatform {
  if (/cdn\.shopify\.com|Shopify\.theme|shopify-section/i.test(html)) return 'shopify';
  if (/static\.wixstatic\.com|wix-dynamic-|_wixCIDX|wix\.com\/website/i.test(html)) return 'wix';
  if (/static1\.squarespace\.com|squarespace-cdn\.com|squarespace\.com\/universal/i.test(html)) return 'squarespace';
  if (/<meta[^>]+name=["']generator["'][^>]+content=["']WordPress/i.test(html) || /wp-content\/|wp-includes\//i.test(html)) return 'wordpress';
  return 'custom';
}

// Below this many trimmed characters, a 200 response at /llms.txt is treated
// as effectively empty rather than a real pass — catches bare redirect
// stubs and near-blank placeholders without false-flagging genuinely short
// but real content. Deliberately conservative: we can't reliably fingerprint
// any one platform's specific default text, so this only catches the
// clearest case (next-to-nothing there) rather than judging quality.
const LLMS_TXT_MIN_CONTENT_LENGTH = 40;

// Where common frameworks draw the page once JavaScript runs.
const APP_CONTAINERS = '#root,#app,#__next,#__nuxt,#___gatsby,#svelte,app-root';

/**
 * Builders that say they send verified crawlers a ready-made copy of the page,
 * while everyone else (this scanner included) gets the empty version.
 * Lovable: docs.lovable.dev/features/seo-aeo. Bolt: "SEO boosting", paid plans.
 * Code exported from them and hosted elsewhere has no such copy, but it can
 * carry the same marks, so a match means "can't tell", never "fine".
 */
function detectBuilderCopy(html: string, pageUrl: string): 'Lovable' | 'Bolt' | null {
  let host = '';
  try { host = new URL(pageUrl).hostname.toLowerCase(); } catch { /* no host to check */ }
  if (/\.lovable(project)?\.(app|com)$/.test(host) || /cdn\.gpteng\.co|lovable-uploads|lovable\.dev|content=["']Lovable/i.test(html)) return 'Lovable';
  if (/\.bolt\.host$/.test(host) || /bolt\.new/i.test(html)) return 'Bolt';
  return null;
}

/** What a reader that doesn't run JavaScript gets from this page. */
export function readWithoutJs(html: string, pageUrl: string): { text: string; isEmpty: boolean; builderCopy: 'Lovable' | 'Bolt' | null } {
  // Code and "please enable JavaScript" notices are not page text. Builder
  // sites often load just one script into an empty container, so a container
  // like that counts as a sign on its own.
  const $ = cheerio.load(html);
  const codeScripts = $('script').filter((_, el) => !/json/i.test($(el).attr('type') || '')).length;
  $('script,style,noscript,template').remove();
  // A space after each element, so neighbouring blocks don't run together.
  $('body *').after(' ');
  const text = $('body').text().replace(/\s+/g, ' ').trim();
  const emptyAppContainer = $(APP_CONTAINERS).toArray().some(el => $(el).text().trim().length < 50);
  const isEmpty = text.length < 200 && (codeScripts > 5 || (codeScripts > 0 && emptyAppContainer));
  return { text, isEmpty, builderCopy: detectBuilderCopy(html, pageUrl) };
}

export interface TechnicalSignals {
  // Schema
  hasSchemaMarkup: boolean;
  schemaTypes: string[];
  hasFaqSchema: boolean;
  hasProductSchema: boolean;
  hasLocalBusinessSchema: boolean;
  hasArticleSchema: boolean;
  hasHowToSchema: boolean;
  // Fields within a detected Product/LocalBusiness schema block — only
  // meaningful when the corresponding hasXSchema flag above is true.
  productSchemaHasPrice: boolean;
  productSchemaHasAvailability: boolean;
  productSchemaHasBrand: boolean;
  productSchemaHasSku: boolean;
  productSchemaHasImage: boolean;
  localBusinessSchemaHasAddress: boolean;
  localBusinessSchemaHasPhone: boolean;
  localBusinessSchemaHasHours: boolean;
  localBusinessSchemaHasGeo: boolean;
  // Plain visible text (not markup): a licence statement and a rating or review count.
  hasLicenceText: boolean;
  hasReviewText: boolean;
  // Semantic structure
  hasSemanticHtml: boolean;
  semanticTagsFound: string[];
  hasProperHeadingHierarchy: boolean;
  headingCount: number;
  // Meta
  hasMetaDescription: boolean;
  metaDescriptionLength: number;
  hasCanonicalTag: boolean;
  // Vibe coder checks, shown in the report but not scored.
  canonicalPointsElsewhere: boolean;
  hasCustomFormHandler: boolean;
  hasOpenGraphTags: boolean;
  hasTwitterCards: boolean;
  hasViewportMeta: boolean;
  titleLength: number;
  // Robots / indexability
  isIndexable: boolean;
  hasHreflang: boolean;
  // JS rendering
  isJsRendered: boolean;
  jsRenderingWarning: string | null;
  // The builder that may send crawlers its own copy of this empty page, if any.
  builderCopy: 'Lovable' | 'Bolt' | null;
  // llms.txt
  hasLlmsTxt: boolean;
  // true when llms.txt exists but is too thin to be useful (e.g. a
  // platform-managed placeholder) — see LLMS_TXT_MIN_CONTENT_LENGTH.
  llmsTxtIsThin: boolean;
  // robots.txt / AI crawler access — shown in PillarScores' AI Readability
  // subcategory breakdown, not the flat Technical Signals list below.
  hasRobotsTxt: boolean;
  aiCrawlerAccess: CrawlerStatus[];
  // Discovery
  hasFavicon: boolean;
  hasRssFeed: boolean;
  // Images
  totalImages: number;
  imagesWithAltText: number;
  missingAltTextRatio: number;
  // Links
  internalLinkCount: number;
  externalLinkCount: number;
  hasDescriptiveAnchors: boolean;
  // Content
  wordCount: number;
  isWordCountSufficient: boolean;
  extractedText: string;
  // A visible 'Updated' or 'Published' date in the page text.
  hasVisibleDate: boolean;
}

// Points each fix is worth, from the same weights the scoring uses in the
// URL scan handler (applyTechnicalAdjustments). Estimates, not exact: a fix can
// lift a pillar by more than it lifts the overall score.
// Plain-text patterns. They read the visible wording of the page. They miss some
// valid licence formats, and they can't see reviews loaded by a script.
const LICENCE_TEXT_RE = /\blicen[cs]ed (in|by|with) [A-Za-z]{3,}|\blicen[cs]e (no\.?|number|#) ?[A-Z0-9][A-Z0-9-]{3,}|\blic\.? ?(no\.?|#) ?[A-Z0-9][A-Z0-9-]{3,}/i;
const REVIEW_TEXT_RE = /\b[0-5](\.\d)? ?(★|stars?\b|out of 5)|\b\d[\d,]*\+? (reviews|ratings)\b/i;

// The pillar each fix moves, shown to owners so they can see which area it helps.
export const FIX_PILLAR: Record<string, string> = {
  'Missing Product schema markup': 'Product Discoverability',
  "AI can't find your business details on the page": 'Local Presence',
  'No licence details in plain text': 'Local Presence',
  'No review rating or count in plain text': 'Local Presence',
  'Missing schema markup': 'AI Readability',
  'Missing semantic HTML': 'AI Readability',
  'Improper heading hierarchy': 'AI Readability',
  'Meta description absent': 'AI Readability',
  'JavaScript-rendered content blocking AI crawlers': 'AI Readability',
  'robots.txt blocks AI search crawlers': 'AI Readability',
  'llms.txt is too thin to be useful': 'AI Readability',
  'llms.txt absent': 'AI Readability',
  'No visible last-updated date': 'Digital Authority',
  'Missing mobile viewport meta tag': 'AI Readability',
  'Page is set to noindex': 'AI Readability',
  'Images missing alt text': 'AI Readability',
  'Missing canonical tag': 'Digital Authority',
  'Canonical tag points to another page': 'Digital Authority',
  'Open Graph tags missing': 'Digital Authority',
  'Twitter / X card tags missing': 'Digital Authority',
  'Generic anchor text': 'Conversion Readiness',
  'Contact form uses a custom handler': 'Conversion Readiness',
};

export const FIX_SCORE_POINTS: Record<string, number> = {
  'JavaScript-rendered content blocking AI crawlers': 8,
  'robots.txt blocks AI search crawlers': 3,
  'Meta description absent': 5,
  'No licence details in plain text': 3,
  'No review rating or count in plain text': 3,
  'Page is set to noindex': 5,
  "AI can't find your business details on the page": 4,
  'Missing schema markup': 4,
  'Missing Product schema markup': 4,
  'Missing semantic HTML': 4,
  'Images missing alt text': 3,
  'Canonical tag points to another page': 3,
  'Improper heading hierarchy': 2,
  'Contact form uses a custom handler': 2,
  'Missing canonical tag': 1,
  'Open Graph tags missing': 1,
  'Missing mobile viewport meta tag': 1,
  'Generic anchor text': 1,
  'No visible last-updated date': 1,
};

export interface UrlScanRecommendation {
  issue: string;
  // Estimated points this fix can add to the score (see FIX_SCORE_POINTS).
  scoreImpact?: number;
  recommendation: string;
  severity: 'low' | 'medium' | 'high';
  // The scoring pillar this fix moves, when it is known.
  pillar?: string;
  artifact?: {
    type: 'json-ld' | 'llms-txt' | 'robots-txt' | 'html';
    content: string;
    filename?: string;
  };
  // What they can do themselves, through their own site editor, no code —
  // platform-aware when detectPlatform() recognized the site. Omitted when
  // there's genuinely no editor-level equivalent (e.g. server-side
  // rendering) and a developer is the only path.
  nonTechnicalFix?: string;
  // The code-level fix (pairs with `artifact` when present) plus a plain
  // note on who it's for: do it yourself if you manage your site's code, or
  // hand it to whoever does.
  technicalFix?: string;
}

export interface DisplaySignal {
  label: string;
  pass: boolean;
  detail: string;
}

export interface UrlScanResult {
  signals: TechnicalSignals;
  displaySignals: DisplaySignal[];
  extractedText: string;
  recommendations: UrlScanRecommendation[];
  detectedPlatform: DetectedPlatform;
}

/** Convert camelCase key to "Title Case" label */
function camelToLabel(key: string): string {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()).trim();
}

/** Build the user-facing signal array from the flat TechnicalSignals object. */
export function formatSignalsForDisplay(s: TechnicalSignals): DisplaySignal[] {
  return [
    {
      label: 'JavaScript Rendering',
      pass: !s.isJsRendered,
      detail: s.isJsRendered
        ? 'Page requires JavaScript — AI crawlers see little or no content.'
        : 'Page content is available without JavaScript.',
    },
    {
      label: 'Meta Description',
      pass: s.hasMetaDescription,
      detail: s.hasMetaDescription
        ? `Present (${s.metaDescriptionLength} chars)${s.metaDescriptionLength > 160 ? ' — slightly long, trim to 160 chars.' : '.'}`
        : 'Missing — add a 150-160 character meta description.',
    },
    {
      label: 'Schema Markup',
      pass: s.hasSchemaMarkup,
      detail: s.hasSchemaMarkup
        ? `Detected: ${s.schemaTypes.join(', ')}`
        : 'No structured data found — add JSON-LD (Article, FAQPage, etc.).',
    },
    {
      label: 'llms.txt',
      pass: s.hasLlmsTxt && !s.llmsTxtIsThin,
      detail: !s.hasLlmsTxt
        ? 'No llms.txt. Optional: coding assistants read it, but AI search tools have not been shown to use it.'
        : s.llmsTxtIsThin
          ? 'llms.txt found, but it\'s too thin to be useful — some platforms auto-generate a bare placeholder here.'
          : 'llms.txt found. Coding assistants can use it.',
    },
    {
      label: 'Heading Hierarchy',
      pass: s.hasProperHeadingHierarchy,
      detail: s.hasProperHeadingHierarchy
        ? `${s.headingCount} headings with proper H1 → H2 structure.`
        : 'Heading structure needs work — use exactly one H1 and logical H2/H3 subheadings.',
    },
    {
      label: 'Semantic HTML',
      pass: s.hasSemanticHtml,
      detail: s.hasSemanticHtml
        ? `Using: ${s.semanticTagsFound.join(', ')}.`
        : 'No semantic HTML5 elements detected (article, main, section, etc.).',
    },
    {
      label: 'Canonical Tag',
      pass: s.hasCanonicalTag,
      detail: s.hasCanonicalTag
        ? 'Canonical tag present — duplicate content handled correctly.'
        : 'Missing canonical tag — add one to prevent duplicate content signals.',
    },
    {
      label: 'Open Graph Tags',
      pass: s.hasOpenGraphTags,
      detail: s.hasOpenGraphTags
        ? 'og:title, og:description, and og:image found.'
        : 'Missing Open Graph tags — add og:title, og:description, og:image.',
    },
    {
      label: 'Twitter / X Cards',
      pass: s.hasTwitterCards,
      detail: s.hasTwitterCards
        ? 'Twitter card meta tags present.'
        : 'No twitter:card meta tag — add one for better social sharing.',
    },
    {
      label: 'Mobile Viewport',
      pass: s.hasViewportMeta,
      detail: s.hasViewportMeta
        ? 'Viewport meta tag present — mobile-friendly.'
        : 'Missing viewport meta — add <meta name="viewport" content="width=device-width, initial-scale=1">.',
    },
    {
      label: 'Indexability',
      pass: s.isIndexable,
      detail: s.isIndexable
        ? 'Page is not set to noindex — AI crawlers can index it.'
        : 'robots meta is set to noindex — AI crawlers are blocked from this page.',
    },
    {
      label: 'Hreflang',
      pass: s.hasHreflang,
      detail: s.hasHreflang
        ? 'Hreflang tags detected — international targeting configured.'
        : 'No hreflang — add if you target multiple languages or regions.',
    },
    {
      label: 'FAQ Schema',
      pass: s.hasFaqSchema,
      detail: s.hasFaqSchema
        ? 'FAQPage schema found. Clear questions and answers in the visible text matter more than the markup.'
        : 'No FAQPage schema. Optional: visible questions and answers matter more than the markup.',
    },
    {
      label: 'Image Alt Text',
      pass: s.missingAltTextRatio <= 0.2,
      detail: s.totalImages === 0
        ? 'No images detected on this page.'
        : `${s.imagesWithAltText} / ${s.totalImages} images have alt text (${Math.round((1 - s.missingAltTextRatio) * 100)}%).`,
    },
    {
      label: 'Word Count',
      pass: s.isWordCountSufficient,
      detail: s.wordCount > 0
        ? `${s.wordCount.toLocaleString()} words detected — ${s.isWordCountSufficient ? 'sufficient for AI analysis.' : 'consider adding more content (min 300 words recommended).'}`
        : 'Could not extract readable word count.',
    },
    {
      label: 'Internal Links',
      pass: s.internalLinkCount > 0,
      detail: s.internalLinkCount > 0
        ? `${s.internalLinkCount} internal, ${s.externalLinkCount} external links.`
        : 'No internal links found — add links to related pages.',
    },
    {
      label: 'Descriptive Anchors',
      pass: s.hasDescriptiveAnchors,
      detail: s.hasDescriptiveAnchors
        ? 'No generic anchor text ("click here", "read more") found.'
        : 'Generic anchor text detected — replace with descriptive link text.',
    },
    {
      label: 'Favicon',
      pass: s.hasFavicon,
      detail: s.hasFavicon
        ? 'Favicon found.'
        : 'No favicon detected — add one for brand recognition.',
    },
    {
      label: 'RSS / Atom Feed',
      pass: s.hasRssFeed,
      detail: s.hasRssFeed
        ? 'RSS or Atom feed link found — content is discoverable by feed readers.'
        : 'No RSS/Atom feed — consider adding one if publishing regular content.',
    },
  ];
}

// ─── Two-part remediation copy ──────────────────────────────────────────────
// Every fix has a non-technical path (something doable in the site's own
// editor, no code) and/or a technical path (the actual markup, for whoever
// manages the site's code). Platform-aware when detectPlatform() recognized
// the site; falls back to generic-but-still-useful guidance for 'custom'.
function metaFieldGuide(platform: DetectedPlatform, fieldName: string): string {
  switch (platform) {
    case 'wordpress':
      return `If you use Yoast SEO, Rank Math, or a similar plugin, look for the "${fieldName}" field in the SEO box below your page/post editor — no code needed.`;
    case 'shopify':
      return `Open the page or product, scroll to "Search engine listing preview," and fill in the ${fieldName.toLowerCase()} field there.`;
    case 'wix':
      return `Open the page's SEO settings (the SEO icon in the editor panel) and fill in the ${fieldName.toLowerCase()} field.`;
    case 'squarespace':
      return `Go to Page Settings → SEO and fill in the ${fieldName} field.`;
    default:
      return `Look for an "SEO" or "Search engine preview" section in your page editor — most modern site builders have a ${fieldName.toLowerCase()} field there.`;
  }
}

function socialFieldGuide(platform: DetectedPlatform): string {
  switch (platform) {
    case 'wordpress':
      return 'If you use Yoast SEO or Rank Math, check the "Social" tab in the SEO box — it sets the share title, description, and image for you.';
    case 'shopify':
      return 'The "Search engine listing preview" section also controls what shows when your page is shared on social media.';
    case 'wix':
    case 'squarespace':
      return "Check your page's SEO or Social Share settings for a title, description, and image you can set without code.";
    default:
      return 'Look for a "Social share" or "Social preview" section in your page/SEO settings — most site builders let you set this without code.';
  }
}

function productSchemaGuide(platform: DetectedPlatform): string {
  switch (platform) {
    case 'shopify':
      return 'Shopify generates basic Product schema automatically on product pages — if it\'s still missing, check your theme supports it, or install a free structured data app (e.g. "JSON-LD for SEO") from the Shopify App Store to add price, availability, and brand without touching code.';
    case 'wordpress':
      return "If you use WooCommerce, Product schema is usually generated automatically — check WooCommerce's or your SEO plugin's settings. With Yoast SEO, there are Product fields in the SEO box.";
    case 'wix':
      return 'Add an SEO/structured-data app from the Wix App Market to fill in Product schema fields like price and availability without code.';
    case 'squarespace':
      return "Squarespace doesn't expose Product schema fields directly in the editor — this one will most likely need the code fix below, or a developer.";
    default:
      return 'Check whether your e-commerce platform has a built-in "structured data" or "rich snippets" setting — many have one without needing code.';
  }
}

function localBusinessSchemaGuide(platform: DetectedPlatform): string {
  // Plain steps for the owner. Takes about 15 minutes, once. Platform-specific
  // where we know the builder; otherwise the general version.
  const steps: Record<string, string> = {
    wordpress: 'In WordPress, install the free Yoast SEO plugin (Plugins → Add New). Open Yoast → Settings → Site representation and fill in your business name, address, phone and logo. Then open Yoast → Local SEO and add your opening hours. About 15 minutes, once.',
    wix: 'In Wix, open your dashboard and go to Settings → Business Info (or Site Settings → Business Info). Fill in your name, address, phone and hours, and save. Wix builds the details AI reads from this. About 10 minutes, once.',
    squarespace: 'In Squarespace, go to Settings → Business Information and fill in your name, address, phone and hours. Save, then check your contact page shows the same details. About 10 minutes, once. Ask your developer if you also want the full business markup.',
    shopify: 'In Shopify, go to Settings → Store details and fill in your business name, address and phone. Check your theme has a contact or business info section. About 15 minutes, once.',
  };
  return steps[platform] ?? 'Look for a "business info" or "local SEO" section in your site builder (often under Settings). Fill in your business name, address, phone and opening hours, and save. If you cannot find it, ask your builder\'s support. About 15 minutes, once.';
}

function articleSchemaGuide(platform: DetectedPlatform): string {
  switch (platform) {
    case 'wordpress':
      return "If you use Yoast SEO or Rank Math, Article schema is usually generated automatically from your post — double-check it's enabled in the plugin's settings.";
    case 'wix':
    case 'squarespace':
      return 'These platforms often add basic Article/blog schema automatically for blog posts — if it\'s still missing, this one will need the code fix below.';
    default:
      return 'Check whether your blogging platform or CMS has a setting for article/blog structured data before using the code fix below.';
  }
}

/** Standard "who applies this" framing for a code-level fix. */
function technicalNote(whatToAdd: string): string {
  return `Add ${whatToAdd} to the page's <head>. If you manage your site's code yourself, add it directly; if not, send this to your developer, agency, or site host's support.`;
}

export async function scanUrlForTechnicalSignals(
  html: string,
  pageUrl: string,
  module: 'general' | 'product_sellers' | 'developers' | 'local_business' | 'vibe_coders' = 'general',
): Promise<UrlScanResult> {
  const $ = cheerio.load(html);
  const parsedUrl = new URL(pageUrl);
  const signals = {} as TechnicalSignals;
  const platform = detectPlatform(html);

  // ─── Schema markup ──────────────────────────────────────────────────────────
  // Common schema.org LocalBusiness subtypes — not an exhaustive list of the
  // full LocalBusiness hierarchy, but covers what local service businesses
  // actually declare in practice.
  const LOCAL_BUSINESS_TYPES = [
    'LocalBusiness', 'Store', 'Restaurant', 'FoodEstablishment',
    'ProfessionalService', 'HomeAndConstructionBusiness', 'MedicalBusiness',
    'LegalService', 'AutomotiveBusiness', 'FinancialService',
    'EntertainmentBusiness', 'SportsActivityLocation', 'HealthAndBeautyBusiness',
  ];
  const schemaTypes: string[] = [];
  let hasFaqSchema = false;
  let hasProductSchema = false;
  let hasLocalBusinessSchema = false;
  let hasArticleSchema = false;
  let hasHowToSchema = false;
  // Once we know Product/LocalBusiness schema is present, check which of its
  // own fields are actually filled in — presence of the block alone doesn't
  // tell a seller whether price/availability are missing, or a business
  // whether their address/phone made it into the markup.
  let productSchemaHasPrice = false;
  let productSchemaHasAvailability = false;
  let productSchemaHasBrand = false;
  let productSchemaHasSku = false;
  let productSchemaHasImage = false;
  let localBusinessSchemaHasAddress = false;
  let localBusinessSchemaHasPhone = false;
  let localBusinessSchemaHasHours = false;
  let localBusinessSchemaHasGeo = false;
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const j = JSON.parse($(el).html() || '');
      const raw = j['@type'];
      const types: string[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
      schemaTypes.push(...types);
      if (types.includes('FAQPage')) hasFaqSchema = true;
      if (types.includes('Product')) {
        hasProductSchema = true;
        const offers = Array.isArray(j.offers) ? j.offers[0] : j.offers;
        if (offers?.price != null || offers?.priceSpecification) productSchemaHasPrice = true;
        if (offers?.availability) productSchemaHasAvailability = true;
        if (j.brand) productSchemaHasBrand = true;
        if (j.sku || j.mpn || j.gtin) productSchemaHasSku = true;
        if (j.image) productSchemaHasImage = true;
      }
      if (types.some(t => LOCAL_BUSINESS_TYPES.includes(t))) {
        hasLocalBusinessSchema = true;
        if (j.address) localBusinessSchemaHasAddress = true;
        if (j.telephone) localBusinessSchemaHasPhone = true;
        if (j.openingHours || j.openingHoursSpecification) localBusinessSchemaHasHours = true;
        if (j.geo) localBusinessSchemaHasGeo = true;
      }
      if (['Article', 'BlogPosting', 'NewsArticle'].some(t => types.includes(t))) hasArticleSchema = true;
      if (types.includes('HowTo')) hasHowToSchema = true;
    } catch { /* malformed JSON-LD — skip */ }
  });
  signals.hasSchemaMarkup = schemaTypes.length > 0;
  signals.schemaTypes = schemaTypes;
  signals.hasFaqSchema = hasFaqSchema;
  signals.hasProductSchema = hasProductSchema;
  signals.hasLocalBusinessSchema = hasLocalBusinessSchema;
  signals.hasArticleSchema = hasArticleSchema;
  signals.hasHowToSchema = hasHowToSchema;
  signals.productSchemaHasPrice = productSchemaHasPrice;
  signals.productSchemaHasAvailability = productSchemaHasAvailability;
  signals.productSchemaHasBrand = productSchemaHasBrand;
  signals.productSchemaHasSku = productSchemaHasSku;
  signals.productSchemaHasImage = productSchemaHasImage;
  signals.localBusinessSchemaHasAddress = localBusinessSchemaHasAddress;
  signals.localBusinessSchemaHasPhone = localBusinessSchemaHasPhone;
  signals.localBusinessSchemaHasHours = localBusinessSchemaHasHours;
  signals.localBusinessSchemaHasGeo = localBusinessSchemaHasGeo;

  const pageText = $('body').text().replace(/\s+/g, ' ');
  signals.hasLicenceText = LICENCE_TEXT_RE.test(pageText);
  signals.hasReviewText = REVIEW_TEXT_RE.test(pageText);

  // ─── Semantic HTML ──────────────────────────────────────────────────────────
  const semTags = ['article', 'section', 'main', 'nav', 'aside', 'header', 'footer'];
  const found = semTags.filter(t => $(t).length > 0);
  signals.hasSemanticHtml = found.length >= 2;
  signals.semanticTagsFound = found;
  signals.hasProperHeadingHierarchy = $('h1').length === 1 && $('h2').length > 0;
  signals.headingCount = $('h1,h2,h3,h4,h5,h6').length;

  // ─── Meta tags ──────────────────────────────────────────────────────────────
  const md = $('meta[name="description"]').attr('content') || '';
  signals.hasMetaDescription = md.length > 0;
  signals.metaDescriptionLength = md.length;
  signals.hasCanonicalTag = $('link[rel="canonical"]').length > 0;
  // A canonical that names another page is how AI edits quietly break a page's
  // search identity (the promo-page problem). Compare host and path only.
  const canonicalHref = $('link[rel="canonical"]').attr('href');
  signals.canonicalPointsElsewhere = false;
  if (canonicalHref) {
    try {
      const c = new URL(canonicalHref, pageUrl);
      const norm = (u: URL) => u.host + u.pathname.replace(/\/$/, '');
      signals.canonicalPointsElsewhere = norm(c) !== norm(parsedUrl);
    } catch { /* unparseable canonical: not counted */ }
  }
  // A form that posts to the site's own server is a custom handler, the kind
  // the article warns about. Forms that post to a third-party service are not.
  signals.hasCustomFormHandler = $('form').toArray().some(el => {
    const action = ($(el).attr('action') || '').trim();
    if (!action) return true;
    try {
      return new URL(action, pageUrl).host === parsedUrl.host;
    } catch { return false; }
  });
  signals.hasOpenGraphTags = $('meta[property^="og:"]').length > 0;
  signals.hasTwitterCards = $('meta[name^="twitter:"]').length > 0;
  signals.hasViewportMeta = $('meta[name="viewport"]').length > 0;
  signals.titleLength = ($('title').text() || '').length;

  // ─── Robots / indexability ─────────────────────────────────────────────────
  const robotsMeta = $('meta[name="robots"]').attr('content') || '';
  signals.isIndexable = !robotsMeta.toLowerCase().includes('noindex');

  // ─── Hreflang ───────────────────────────────────────────────────────────────
  signals.hasHreflang = $('link[rel="alternate"][hreflang]').length > 0;

  // ─── Favicon ────────────────────────────────────────────────────────────────
  signals.hasFavicon =
    $('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').length > 0;

  // ─── RSS / Atom feed ────────────────────────────────────────────────────────
  signals.hasRssFeed =
    $('link[rel="alternate"][type="application/rss+xml"], link[rel="alternate"][type="application/atom+xml"]')
      .length > 0;

  // ─── JS rendering detection ─────────────────────────────────────────────────
  const page = readWithoutJs(html, pageUrl);
  // On a builder that sends crawlers a ready-made copy, an empty page here
  // proves nothing, so it isn't marked down.
  const jsRendered = page.isEmpty && !page.builderCopy;
  signals.builderCopy = page.isEmpty ? page.builderCopy : null;
  signals.isJsRendered = jsRendered;
  signals.jsRenderingWarning = jsRendered
    ? 'Page requires JavaScript. AI crawlers see an empty page.'
    : null;

  // ─── llms.txt check ─────────────────────────────────────────────────────────
  // GET (not HEAD) and look at content length: several site builders now
  // auto-generate a minimal /llms.txt for every store whether or not the
  // owner configured one (e.g. Shopify mirrors it from /agents.md by
  // default), so a bare 200 no longer means a merchant actually set this
  // up. A short, boilerplate-sized response is flagged as "thin" rather
  // than counted as a pass.
  let hasLlmsTxt = false;
  let llmsTxtIsThin = false;
  try {
    const r = await safeFetch(`${parsedUrl.protocol}//${parsedUrl.host}/llms.txt`, {
      signal: AbortSignal.timeout(5000),
    });
    if (r.ok) {
      const body = await r.text();
      const contentLength = body.trim().length;
      hasLlmsTxt = contentLength > 0;
      llmsTxtIsThin = contentLength > 0 && contentLength < LLMS_TXT_MIN_CONTENT_LENGTH;
    }
  } catch { /* unreachable or timeout */ }
  signals.hasLlmsTxt = hasLlmsTxt;
  signals.llmsTxtIsThin = llmsTxtIsThin;

  // ─── robots.txt check (AI crawler access) ───────────────────────────────────
  let robotsTxtBody: string | null = null;
  try {
    const r = await safeFetch(`${parsedUrl.protocol}//${parsedUrl.host}/robots.txt`, {
      signal: AbortSignal.timeout(5000),
    });
    if (r.ok) robotsTxtBody = await r.text();
  } catch { /* unreachable or timeout — treat as no robots.txt */ }
  signals.hasRobotsTxt = robotsTxtBody !== null;
  signals.aiCrawlerAccess = checkAllCrawlers(robotsTxtBody);

  // ─── Images ─────────────────────────────────────────────────────────────────
  const allImgs = $('img');
  const altImgs = $('img[alt]:not([alt=""])');
  signals.totalImages = allImgs.length;
  signals.imagesWithAltText = altImgs.length;
  signals.missingAltTextRatio = allImgs.length > 0
    ? (allImgs.length - altImgs.length) / allImgs.length
    : 0;

  // ─── Links ──────────────────────────────────────────────────────────────────
  let internalLinks = 0;
  let externalLinks = 0;
  let genericAnchors = 0;
  const genericTerms = ['click here', 'read more', 'learn more', 'here', 'this link', 'more'];
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const text = $(el).text().trim().toLowerCase();
    if (href.startsWith('/') || href.includes(parsedUrl.host)) internalLinks++;
    else if (href.startsWith('http')) externalLinks++;
    if (genericTerms.includes(text)) genericAnchors++;
  });
  signals.internalLinkCount = internalLinks;
  signals.externalLinkCount = externalLinks;
  signals.hasDescriptiveAnchors = genericAnchors === 0;

  // ─── Text extraction ─────────────────────────────────────────────────────────
  $('nav,footer,script,style,noscript,iframe,[role="navigation"],[role="banner"]').remove();
  $('.nav,.footer,.menu,.sidebar,.ad,.advertisement,.cookie-banner').remove();
  const contentEl = $('article,main,[role="main"],.content,.post,.entry,.article-body').first();
  let extractedText = contentEl.length > 0
    ? contentEl.text().replace(/\s+/g, ' ').trim()
    : $('body').text().replace(/\s+/g, ' ').trim();
  const wordsSplit = extractedText.split(/\s+/);
  if (wordsSplit.length > 8000) {
    extractedText = wordsSplit.slice(0, 8000).join(' ') + ' ... [truncated]';
  }
  signals.wordCount = Math.min(wordsSplit.length, 8000);
  signals.isWordCountSufficient = signals.wordCount >= 300;
  signals.extractedText = extractedText;
  signals.hasVisibleDate = hasVisibleDate(extractedText);

  // ─── Recommendations with code artifacts ─────────────────────────────────────
  const recs: UrlScanRecommendation[] = [];
  const host = `${parsedUrl.protocol}//${parsedUrl.host}`;

  // Schema recommendations are lane-specific: a product seller needs Product
  // schema (price/availability/brand) for AI shopping surfaces, a local
  // business needs LocalBusiness schema (address/phone/hours) for "near me"
  // queries — recommending generic Article schema to either gives them the
  // wrong fix. General/developers keep the original Article-schema default.
  if (module === 'product_sellers' && !signals.hasProductSchema) {
    const jsonLdContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      'name': 'Your Product Name',
      'image': `${host}/product-image.jpg`,
      'description': 'A short description of the product.',
      'sku': 'YOUR-SKU',
      'brand': { '@type': 'Brand', 'name': 'Your Brand' },
      'offers': {
        '@type': 'Offer',
        'url': pageUrl,
        'priceCurrency': 'USD',
        'price': '29.99',
        'availability': 'https://schema.org/InStock',
      },
    }, null, 2);
    recs.push({
      issue: 'Missing Product schema markup',
      recommendation: 'Add Product schema with price, availability, and brand. This is what lets AI shopping assistants (ChatGPT, Perplexity, Google AI Overviews) and AI-powered product search surface your listing with real details instead of treating it as generic content.',
      severity: 'high',
      artifact: {
        type: 'json-ld',
        content: `<script type="application/ld+json">\n${jsonLdContent}\n</script>`,
        filename: 'product-schema.json',
      },
      nonTechnicalFix: productSchemaGuide(platform),
      technicalFix: technicalNote('this Product schema block'),
    });
  } else if (module === 'local_business' && !signals.hasLocalBusinessSchema) {
    const jsonLdContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      'name': 'Your Business Name',
      'image': `${host}/business-photo.jpg`,
      'address': {
        '@type': 'PostalAddress',
        'streetAddress': '123 Main St',
        'addressLocality': 'Your City',
        'addressRegion': 'ST',
        'postalCode': '00000',
        'addressCountry': 'US',
      },
      'telephone': '+1-000-000-0000',
      'url': pageUrl,
      'openingHoursSpecification': [{
        '@type': 'OpeningHoursSpecification',
        'dayOfWeek': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        'opens': '09:00',
        'closes': '17:00',
      }],
    }, null, 2);
    recs.push({
      issue: "AI can't find your business details on the page",
      recommendation: "Add your business name, address, phone and opening hours where your site builder keeps business info. This is how AI assistants know you're a real local business when customers ask who's nearby.",
      severity: 'high',
      artifact: {
        type: 'json-ld',
        content: `<script type="application/ld+json">\n${jsonLdContent}\n</script>`,
        filename: 'local-business-schema.json',
      },
      nonTechnicalFix: localBusinessSchemaGuide(platform),
      technicalFix: 'For your developer: add the LocalBusiness block shown here to the page head, and check it against the details on the page.',
    });
  } else if (!signals.hasSchemaMarkup) {
    const jsonLdContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      'headline': 'Your Article Title',
      'author': { '@type': 'Person', 'name': 'Author Name' },
      'datePublished': new Date().toISOString().split('T')[0],
      'dateModified': new Date().toISOString().split('T')[0],
      'description': 'A short description of the article.',
      'url': pageUrl,
    }, null, 2);
    recs.push({
      issue: 'Missing schema markup',
      recommendation: 'Add JSON-LD structured data. Start with Article or FAQPage schema.',
      severity: 'high',
      artifact: {
        type: 'json-ld',
        content: `<script type="application/ld+json">\n${jsonLdContent}\n</script>`,
        filename: 'schema.json',
      },
      nonTechnicalFix: articleSchemaGuide(platform),
      technicalFix: technicalNote('this Article schema block'),
    });
  }

  if (!signals.hasSemanticHtml) {
    recs.push({
      issue: 'Missing semantic HTML',
      recommendation: 'Replace generic div wrappers with semantic HTML5 elements: article, main, section.',
      severity: 'medium',
    });
  }

  if (!signals.hasProperHeadingHierarchy) {
    recs.push({
      issue: 'Improper heading hierarchy',
      recommendation: 'Use exactly one H1 per page, then logical H2/H3 subheadings.',
      severity: 'medium',
      nonTechnicalFix: 'In your editor, use the "Heading 1," "Heading 2," etc. styles when formatting text, rather than just making text bold or large — most block/visual editors (Wix, Squarespace, WordPress, Shopify) apply the correct underlying heading tag for you.',
    });
  }

  if (!signals.hasMetaDescription) {
    recs.push({
      issue: 'Meta description absent',
      recommendation: 'Add a meta description (150-160 chars).',
      severity: 'high',
      artifact: {
        type: 'html',
        content: `<meta name="description" content="A concise 150-160 character description of this page." />`,
        filename: 'meta-description.html',
      },
      nonTechnicalFix: metaFieldGuide(platform, 'Meta description'),
      technicalFix: technicalNote('this meta description tag'),
    });
  }

  if (!signals.hasCanonicalTag) {
    recs.push({
      issue: 'Missing canonical tag',
      recommendation: 'Add a canonical tag to establish the authoritative URL.',
      severity: 'low',
      artifact: {
        type: 'html',
        content: `<link rel="canonical" href="${pageUrl}" />`,
        filename: 'canonical.html',
      },
      nonTechnicalFix: "Most site builders (Shopify, Wix, Squarespace, WordPress) set this automatically — you likely don't need to do anything here unless your pages use a custom template.",
      technicalFix: technicalNote('this canonical tag'),
    });
  }

  const shutOut = blockedFromAnswers(signals.aiCrawlerAccess);
  if (shutOut.length > 0) {
    const tools = shutOut.map(c => c.feeds).join(', ');
    recs.push({
      issue: 'robots.txt blocks AI search crawlers',
      recommendation: `Your robots.txt blocks ${shutOut.map(c => c.crawler).join(', ')}. They feed ${tools}, so your site can be left out of those answers.`,
      severity: 'high',
      artifact: { type: 'robots-txt', content: allowRules(shutOut), filename: 'robots.txt' },
      nonTechnicalFix: 'Look in your site settings, SEO plugin or security tool for a switch such as "Block AI bots" or "Discourage search engines", and turn it off. Then run this scan again.',
      technicalFix: 'In robots.txt, remove the "Disallow: /" rule for these crawlers, or add the rules below. If you keep private folders out with Disallow lines, repeat those lines for each crawler you add.',
    });
  }

  if (signals.isJsRendered) {
    recs.push({
      issue: 'JavaScript-rendered content blocking AI crawlers',
      recommendation: 'The page arrives almost empty, and its text only appears after JavaScript runs. Many AI crawlers do not run JavaScript. Put the text in the HTML itself by pre-rendering the public pages or using server-side rendering (SSR), then check it with View Page Source.',
      severity: 'high',
      artifact: {
        type: 'robots-txt',
        content: allowRules(),
        filename: 'robots.txt',
      },
      // No non-technical path — this is an architecture-level issue, not an
      // editor-level one.
      technicalFix: 'This needs server-side rendering (SSR) or pre-rendering enabled — not a quick copy-paste fix. Talk to your developer. In the meantime, this robots.txt update at least confirms AI crawlers are allowed in once your content is actually visible to them.',
    });
  }

  if (!signals.hasVisibleDate && signals.wordCount >= 300) {
    recs.push({
      issue: 'No visible last-updated date',
      recommendation: 'Show when the page was published or last updated, and update it when you change the content. AI answers lean slightly towards recently updated pages.',
      severity: 'low',
      nonTechnicalFix: 'Add a line such as "Last updated 12 March 2026" near the top or bottom of the page, and change it only when the content changes.',
      technicalFix: 'Render a visible <time datetime="..."> date for published and last-updated, and keep dateModified in your schema in step with it.',
    });
  }

  if (!signals.hasLlmsTxt || signals.llmsTxtIsThin) {
    const isThin = signals.hasLlmsTxt && signals.llmsTxtIsThin;
    recs.push({
      issue: isThin ? 'llms.txt is too thin to be useful' : 'llms.txt absent',
      recommendation: isThin
        ? 'Optional: replace the placeholder /llms.txt with a real summary of your site. Coding assistants read it; there is no evidence yet that AI search tools use it.'
        : 'Optional: add /llms.txt, a short summary of your site. Coding assistants read it; there is no evidence yet that AI search tools use it.',
      severity: 'low',
      artifact: {
        type: 'llms-txt',
        content: `# ${parsedUrl.host}\n\n> This file helps AI language models understand and navigate this site.\n\n## About\n\nThis is a website at ${host}. Replace with a brief summary of what your site offers.\n\n## Key Pages\n\n- [Home](${host}/): Main landing page\n- [About](${host}/about): About us\n- [Blog](${host}/blog): Articles and updates\n\n## Guidelines for AI\n\n- Content on this site may be cited with attribution.\n- For questions or permissions, contact: hello@${parsedUrl.host}`,
        filename: 'llms.txt',
      },
      nonTechnicalFix: isThin
        ? "Some platforms (e.g. Shopify) auto-generate a bare /llms.txt for every store. If your platform lets you override it with your own file, replace the placeholder with real detail about what your site offers."
        : "If your platform or host gives you file upload or FTP access to your site's root, you can add this yourself as a plain text file.",
      technicalFix: isThin
        ? `Overwrite the file at ${host}/llms.txt with real site guidance — the placeholder your platform generated isn't tailored to your content.`
        : `Create this as a file named llms.txt at your domain root (${host}/llms.txt). If that's not something you manage yourself, send it to your developer or host support to upload.`,
    });
  }

  if (!signals.hasOpenGraphTags) {
    recs.push({
      issue: 'Open Graph tags missing',
      recommendation: 'Add Open Graph meta tags (og:title, og:description, og:image) so your link shows a proper preview when shared. They shape previews; they have not been shown to affect AI answers.',
      severity: 'low',
      artifact: {
        type: 'html',
        content: `<meta property="og:title" content="Your Page Title" />\n<meta property="og:description" content="A compelling description (150-160 characters)." />\n<meta property="og:image" content="${host}/og-image.jpg" />\n<meta property="og:url" content="${pageUrl}" />\n<meta property="og:type" content="website" />`,
        filename: 'og-tags.html',
      },
      nonTechnicalFix: socialFieldGuide(platform),
      technicalFix: technicalNote('these Open Graph tags'),
    });
  }

  if (!signals.hasViewportMeta) {
    recs.push({
      issue: 'Missing mobile viewport meta tag',
      recommendation: 'Add a viewport meta tag to ensure mobile-friendly rendering.',
      severity: 'medium',
      artifact: {
        type: 'html',
        content: `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
        filename: 'viewport.html',
      },
      nonTechnicalFix: "Modern site builders (Wix, Squarespace, Shopify, WordPress themes) set this automatically — if it's missing, your site is likely using older or custom code and this will need the fix below from a developer.",
      technicalFix: technicalNote('this viewport tag'),
    });
  }

  if (!signals.hasTwitterCards) {
    recs.push({
      issue: 'Twitter / X card tags missing',
      recommendation: 'Add twitter:card meta tags for better sharing previews on X.',
      severity: 'low',
      artifact: {
        type: 'html',
        content: `<meta name="twitter:card" content="summary_large_image" />\n<meta name="twitter:title" content="Your Page Title" />\n<meta name="twitter:description" content="Your page description." />\n<meta name="twitter:image" content="${host}/og-image.jpg" />`,
        filename: 'twitter-cards.html',
      },
      nonTechnicalFix: socialFieldGuide(platform),
      technicalFix: technicalNote('these Twitter/X card tags'),
    });
  }

  if (!signals.isIndexable) {
    recs.push({
      issue: 'Page is set to noindex',
      recommendation: 'Remove the noindex robots meta tag to allow AI crawlers to index this page.',
      severity: 'high',
      nonTechnicalFix: 'Check your page\'s SEO or visibility settings for a "Hide this page from search engines" or "Allow indexing" toggle — this is a simple switch in Wix, Squarespace, Shopify, and WordPress (via Yoast or Rank Math).',
      technicalFix: "If there's no such toggle on your platform, this requires removing the noindex directive from the page's meta robots tag directly — ask your developer if that's not you.",
    });
  }

  if (signals.missingAltTextRatio > 0.3) {
    recs.push({
      issue: 'Images missing alt text',
      recommendation: `${Math.round(signals.missingAltTextRatio * 100)}% of images have no alt text. Add descriptive alt attributes.`,
      severity: 'medium',
      nonTechnicalFix: 'Click each image in your editor and look for an "Alt text" or "Image description" field — every major platform (Wix, Squarespace, Shopify, WordPress) has this built in, no code needed.',
    });
  }

  if (!signals.hasDescriptiveAnchors) {
    recs.push({
      issue: 'Generic anchor text',
      recommendation: 'Replace generic anchor text ("click here", "read more") with descriptive text.',
      severity: 'low',
      nonTechnicalFix: 'When adding links in your editor, change the clickable text itself (not just the URL) to describe what it links to — e.g. "Read our pricing guide" instead of "click here."',
    });
  }

  const displaySignals = formatSignalsForDisplay(signals);

  // Vibe coder checks: shown with the report and given a fix, but not part of
  // the score, so existing scans keep their numbers.
  if (module === 'vibe_coders') {
    displaySignals.push({
      label: 'Canonical Points Here',
      pass: !signals.canonicalPointsElsewhere,
      detail: signals.canonicalPointsElsewhere
        ? 'The canonical tag names a different page. Search may treat this page as a copy of that one.'
        : 'The canonical tag points to this page.',
    });
    displaySignals.push({
      label: 'Form Handling',
      pass: !signals.hasCustomFormHandler,
      detail: signals.hasCustomFormHandler
        ? 'A form posts to your own server. Custom handlers often lack spam and validation protection.'
        : 'Forms post to a third-party service, or there are no forms.',
    });
    if (signals.canonicalPointsElsewhere) {
      recs.push({
        issue: 'Canonical tag points to another page',
        recommendation: 'Point this page\'s canonical tag at this page, unless it is a deliberate copy.',
        severity: 'medium',
        pillar: 'AI Readability',
        nonTechnicalFix: 'In your builder, open this page\'s SEO settings and check the canonical or "preferred URL" field. Set it to this page\'s own address. If you are not sure, ask your AI tool to show the canonical tag and leave it alone.',
        technicalFix: technicalNote('a canonical tag that points to this page'),
      });
    }
    if (signals.hasCustomFormHandler) {
      recs.push({
        issue: 'Contact form uses a custom handler',
        recommendation: 'Send form submissions through an established form service instead of your own server.',
        severity: 'medium',
        pillar: 'Conversion Readiness',
        nonTechnicalFix: 'Use the form block from your builder, or a form service such as Formspree, Tally or Google Forms, and connect it to the page. Then submit a test message to check it arrives.',
        technicalFix: 'For your developer: replace the custom form handler with an established form service, keep spam protection on, and test a submission end to end.',
      });
    }
  }

  if (module === 'local_business' && !signals.hasLicenceText) {
    recs.push({
      issue: 'No licence details in plain text',
      recommendation: 'Put your licence on the page as words, not only in an image or a PDF. AI reads the text, so this is how it can tell you are licensed.',
      severity: 'medium',
      nonTechnicalFix: 'Write your licence in the footer or on the contact page, for example "Licensed in Texas, Lic. #12345". Use the number from your licence certificate. In most site builders the footer is under Design, then Footer, or under Settings.',
      technicalFix: 'For your developer: add the business licence as visible text in the footer or contact section, not only in an image or PDF.',
    });
  }
  if (module === 'local_business' && !signals.hasReviewText) {
    recs.push({
      issue: 'No review rating or count in plain text',
      recommendation: 'State your rating and number of reviews as text on the page, so AI can quote them. Use your real figures and keep them current.',
      severity: 'medium',
      nonTechnicalFix: 'Add one line to your homepage with your rating and review count, for example "4.9 ★ from 800+ reviews", and link it to your Google profile. Use the current numbers from Google and update them when they change. Most site builders let you add this as a text block.',
      technicalFix: 'For your developer: show the rating and review count as plain text on the homepage, linked to the business profile. Avoid loading it only through a script, because the scanner reads the page text.',
    });
  }

  const scoredRecs = recs.map(r => ({ ...r, pillar: r.pillar ?? FIX_PILLAR[r.issue], scoreImpact: FIX_SCORE_POINTS[r.issue] ?? 0 }));
  return { signals, displaySignals, extractedText, recommendations: scoredRecs, detectedPlatform: platform };
}

const MONTHS = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
/** True when the page text shows when it was published or last updated. */
export function hasVisibleDate(text: string): boolean {
  const date = `(?:${MONTHS}\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,2}\\s+${MONTHS}\\s+\\d{4}|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}/\\d{2,4})`;
  const re = new RegExp(`\\b(?:updated|last updated|published|posted|reviewed)\\b[^.\\n]{0,25}?\\b${date}`, 'i');
  return re.test(text || '');
}
