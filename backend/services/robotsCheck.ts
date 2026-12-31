// services/robotsCheck.ts — shared robots.txt / AI-crawler-access parsing.
// Used by both Repo Analysis (reads robots.txt from the repo's source tree)
// and URL Scanner (fetches robots.txt live from the deployed site).
//
// Parses actual User-agent/Allow/Disallow blocks instead of a substring
// search, so a crawler explicitly blocked under its own name (or by a
// `User-agent: *` block it isn't carved out of) is reported as blocked —
// not as "allowed" just because its name appears somewhere in the file.

export type CrawlerAccess = 'allowed' | 'blocked' | 'not_mentioned';

export interface CrawlerStatus {
  crawler: string;
  access: CrawlerAccess;
  // What an owner loses by blocking it: a place in answers, or only training.
  use?: 'answers' | 'training';
  // The AI tool it feeds, in plain words.
  feeds?: string;
}

/**
 * Crawlers that decide whether a site can appear in AI answers, per each
 * operator's documentation. Blocking one of these costs visibility.
 *   OpenAI: developers.openai.com/api/docs/bots
 *   Anthropic: support.claude.com/en/articles/8896518
 *   Google: AI Overviews and AI Mode use Googlebot; Google-Extended covers
 *   Gemini app answers and training.
 */
export const ANSWER_CRAWLERS = [
  { crawler: 'OAI-SearchBot', feeds: 'ChatGPT search' },
  { crawler: 'Claude-SearchBot', feeds: 'Claude search' },
  { crawler: 'PerplexityBot', feeds: 'Perplexity' },
  { crawler: 'Googlebot', feeds: 'Google and AI Overviews' },
  { crawler: 'Google-Extended', feeds: 'Gemini' },
  { crawler: 'Bingbot', feeds: 'Bing and Copilot' },
] as const;

/** Crawlers that collect training data. Blocking them is a fair choice, not a fault. */
export const TRAINING_CRAWLERS = [
  { crawler: 'GPTBot', feeds: 'OpenAI training' },
  { crawler: 'ClaudeBot', feeds: 'Anthropic training' },
] as const;

interface RobotsRule {
  type: 'allow' | 'disallow';
  path: string;
}

interface RobotsBlock {
  userAgent: string;
  rules: RobotsRule[];
}

/**
 * Parse a robots.txt body into its User-agent blocks, each carrying the
 * Allow/Disallow rules that apply to it, in file order. Consecutive
 * `User-agent:` lines (before any rule line) are treated as a group that
 * shares the rules which follow, per the robots.txt spec.
 */
function parseBlocks(robotsTxt: string): RobotsBlock[] {
  const blocks: RobotsBlock[] = [];
  let currentGroup: RobotsBlock[] = [];
  let groupHasRules = false;

  for (const rawLine of robotsTxt.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (key === 'user-agent') {
      if (groupHasRules) {
        currentGroup = [];
        groupHasRules = false;
      }
      const block: RobotsBlock = { userAgent: value, rules: [] };
      blocks.push(block);
      currentGroup.push(block);
    } else if (key === 'allow' || key === 'disallow') {
      if (currentGroup.length === 0) continue; // rule before any User-agent — ignore
      groupHasRules = true;
      for (const block of currentGroup) {
        block.rules.push({ type: key, path: value });
      }
    }
  }

  return blocks;
}

/**
 * Whether a block disallows the whole site. Only root-level rules ("/" or
 * the empty "Disallow:" that means "disallow nothing") are considered —
 * this is a site-wide access check, not full path-level robots.txt
 * compliance. The last matching directive in file order wins, which is how
 * a specific Allow placed after a blanket Disallow (or vice versa) is
 * conventionally resolved for an exact-path match.
 */
function blockDisallowsRoot(block: RobotsBlock): boolean {
  let blocked = false;
  for (const rule of block.rules) {
    if (rule.path === '/') {
      blocked = rule.type === 'disallow';
    } else if (rule.path === '' && rule.type === 'disallow') {
      blocked = false; // "Disallow:" with no path means allow everything
    }
  }
  return blocked;
}

/**
 * Determine one crawler's access: check its own User-agent block first,
 * fall back to the wildcard `User-agent: *` block, and if neither exists,
 * it's "not mentioned" — which robots.txt treats as allowed by default.
 */
export function checkCrawlerAccess(robotsTxt: string, crawler: string): CrawlerAccess {
  const blocks = parseBlocks(robotsTxt || '');
  // Several groups for one crawler count as one, so a fix added at the end of
  // the file is seen.
  const own = blocks.filter(b => b.userAgent.toLowerCase() === crawler.toLowerCase());
  if (own.length > 0) {
    return blockDisallowsRoot({ userAgent: crawler, rules: own.flatMap(b => b.rules) }) ? 'blocked' : 'allowed';
  }
  const wildcard = blocks.find(b => b.userAgent === '*');
  if (wildcard) {
    return blockDisallowsRoot(wildcard) ? 'blocked' : 'allowed';
  }
  return 'not_mentioned';
}

/** Check every crawler we track against a robots.txt body (or null/absent). */
export function checkAllCrawlers(robotsTxt: string | null): CrawlerStatus[] {
  const text = robotsTxt || '';
  const check = (use: 'answers' | 'training') => (c: { crawler: string; feeds: string }) =>
    ({ crawler: c.crawler, access: checkCrawlerAccess(text, c.crawler), use, feeds: c.feeds });
  return [...ANSWER_CRAWLERS.map(check('answers')), ...TRAINING_CRAWLERS.map(check('training'))];
}

/** The blocked crawlers that cost visibility in AI answers. */
export function blockedFromAnswers(statuses: CrawlerStatus[]): CrawlerStatus[] {
  return statuses.filter(s => s.access === 'blocked' && s.use !== 'training');
}

/** Rules that let the given crawlers in (all answer crawlers by default). */
export function allowRules(crawlers: readonly { crawler: string }[] = ANSWER_CRAWLERS): string {
  return `# Let AI search tools read this site\n${crawlers.map(c => `User-agent: ${c.crawler}\nAllow: /`).join('\n\n')}`;
}

/**
 * Score a repo's AI-crawler access out of 17: 5 points for the file existing,
 * 2 points per answer crawler that isn't blocked. "Allowed" and "not
 * mentioned" both count, since silence in robots.txt means allowed. Training
 * crawlers don't affect the score.
 */
export function scoreAiCrawlerAccess(hasRobotsTxt: boolean, statuses: CrawlerStatus[]): number {
  const open = statuses.filter(s => s.use !== 'training' && s.access !== 'blocked').length;
  return (hasRobotsTxt ? 5 : 0) + open * 2;
}
