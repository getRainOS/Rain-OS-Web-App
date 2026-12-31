import { describe, it, expect } from 'vitest';
import { checkCrawlerAccess, checkAllCrawlers, scoreAiCrawlerAccess, blockedFromAnswers, allowRules, ANSWER_CRAWLERS, TRAINING_CRAWLERS } from '../services/robotsCheck';

describe('checkCrawlerAccess', () => {
  it('returns not_mentioned when the file is empty', () => {
    expect(checkCrawlerAccess('', 'GPTBot')).toBe('not_mentioned');
  });

  it('returns not_mentioned when neither the crawler nor a wildcard block appears', () => {
    const txt = 'User-agent: Bingbot\nDisallow: /private';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('not_mentioned');
  });

  it('detects an explicit per-crawler block', () => {
    const txt = 'User-agent: GPTBot\nDisallow: /';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('blocked');
  });

  it('is case-insensitive on the crawler name', () => {
    const txt = 'User-agent: gptbot\nDisallow: /';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('blocked');
  });

  it('treats an explicit Allow: / as allowed', () => {
    const txt = 'User-agent: GPTBot\nAllow: /';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('allowed');
  });

  it('does NOT flag a crawler as allowed just because its name appears elsewhere in a Disallow block — the old substring-match false positive', () => {
    const txt = 'User-agent: GPTBot\nDisallow: /';
    // Old logic: (robotsTxt||'').includes('gptbot') → true → wrongly "allowed".
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('blocked');
  });

  it('falls back to the wildcard block when the crawler has no block of its own', () => {
    const txt = 'User-agent: *\nDisallow: /';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('blocked');
  });

  it('a specific Allow overrides a blanket wildcard Disallow', () => {
    const txt = 'User-agent: *\nDisallow: /\n\nUser-agent: GPTBot\nAllow: /';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('allowed');
  });

  it('a specific Disallow overrides an allow-all wildcard', () => {
    const txt = 'User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('blocked');
  });

  it('groups consecutive User-agent lines so they share the same rules', () => {
    const txt = 'User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('blocked');
    expect(checkCrawlerAccess(txt, 'ClaudeBot')).toBe('blocked');
  });

  it('a sub-path Disallow does not block the whole site', () => {
    const txt = 'User-agent: GPTBot\nDisallow: /private';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('allowed');
  });

  it('an empty Disallow value means allow everything, even after a prior blanket Disallow', () => {
    const txt = 'User-agent: GPTBot\nDisallow: /\nDisallow:';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('allowed');
  });

  it('ignores comments and blank lines', () => {
    const txt = '# block AI\nUser-agent: GPTBot\n\nDisallow: /\n# end';
    expect(checkCrawlerAccess(txt, 'GPTBot')).toBe('blocked');
  });
});

describe('checkAllCrawlers', () => {
  it('checks every tracked crawler, answer crawlers first', () => {
    const statuses = checkAllCrawlers(null);
    expect(statuses.map(s => s.crawler)).toEqual([...ANSWER_CRAWLERS, ...TRAINING_CRAWLERS].map(c => c.crawler));
    expect(statuses.every(s => s.access === 'not_mentioned')).toBe(true);
  });

  it('reports a mix of allowed, blocked, and not_mentioned', () => {
    const txt = [
      'User-agent: GPTBot',
      'Disallow: /',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      '',
      'User-agent: *',
      'Allow: /',
    ].join('\n');
    const statuses = checkAllCrawlers(txt);
    const byName = Object.fromEntries(statuses.map(s => [s.crawler, s.access]));
    expect(byName['GPTBot']).toBe('blocked');
    expect(byName['ClaudeBot']).toBe('allowed');
    expect(byName['Google-Extended']).toBe('allowed'); // falls back to "*" Allow
    expect(byName['PerplexityBot']).toBe('allowed');
  });

  it('treats a null robots.txt the same as an empty one', () => {
    expect(checkAllCrawlers(null)).toEqual(checkAllCrawlers(''));
  });
});

describe('crawlers that feed AI answers', () => {
  it('flags ChatGPT search being blocked, but not training', () => {
    const search = checkAllCrawlers('User-agent: OAI-SearchBot\nDisallow: /');
    expect(blockedFromAnswers(search).map(c => c.crawler)).toEqual(['OAI-SearchBot']);
    const training = checkAllCrawlers('User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /');
    expect(blockedFromAnswers(training)).toEqual([]);
  });

  it('sees the fix when it is added to the end of the file', () => {
    const before = 'User-agent: PerplexityBot\nDisallow: /';
    const blocked = blockedFromAnswers(checkAllCrawlers(before));
    expect(blocked).toHaveLength(1);
    expect(blockedFromAnswers(checkAllCrawlers(`${before}\n\n${allowRules(blocked)}`))).toEqual([]);
  });
});

describe('scoreAiCrawlerAccess', () => {
  it('scores 17 with a file and nothing blocked, and 12 without a file', () => {
    expect(scoreAiCrawlerAccess(true, checkAllCrawlers('User-agent: *\nAllow: /'))).toBe(17);
    expect(scoreAiCrawlerAccess(false, checkAllCrawlers(null))).toBe(12);
  });

  it('takes 2 points for each blocked answer crawler and none for training', () => {
    expect(scoreAiCrawlerAccess(true, checkAllCrawlers('User-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: GPTBot\nDisallow: /'))).toBe(15);
    expect(scoreAiCrawlerAccess(true, checkAllCrawlers('User-agent: *\nDisallow: /'))).toBe(5);
  });
});
