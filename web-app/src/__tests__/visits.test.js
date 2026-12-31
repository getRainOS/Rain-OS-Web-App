import { describe, it, expect, beforeEach } from 'vitest';
import { getSource, sourceFrom } from '../lib/visits.js';

describe('where a visitor came from', () => {
  beforeEach(() => { localStorage.clear(); window.history.replaceState(null, '', '/'); });

  it('uses a tagged link first, then the linking site', () => {
    expect(sourceFrom('?ref=SideProject', 'https://www.reddit.com/', 'getrainos.com')).toBe('sideproject');
    expect(sourceFrom('', 'https://www.reddit.com/r/x', 'getrainos.com')).toBe('reddit');
    expect(sourceFrom('', 'https://gemini.google.com/', 'getrainos.com')).toBe('gemini');
    expect(sourceFrom('', 'https://www.google.co.uk/', 'getrainos.com')).toBe('google');
    expect(sourceFrom('', 'https://www.someblog.com/a', 'getrainos.com')).toBe('someblog.com');
    expect(sourceFrom('', '', 'getrainos.com')).toBe('direct');
    expect(sourceFrom('?ref=<b>', 'https://www.getrainos.com/', 'getrainos.com')).toBe('direct');
  });

  it('keeps the first real source, and lets one replace a direct visit', () => {
    expect(getSource()).toBe('direct');
    window.history.replaceState(null, '', '/?ref=vibecoding');
    expect(getSource()).toBe('vibecoding');
    window.history.replaceState(null, '', '/pricing');
    expect(getSource()).toBe('vibecoding');
    window.history.replaceState(null, '', '/?ref=x');
    expect(getSource()).toBe('vibecoding');
  });
});
