import { describe, expect, it, vi } from 'vitest';
vi.mock('../services/db', () => ({ pool: {} }));
vi.mock('../services/dbService', () => ({ findUserByApiKey: vi.fn(), incrementUserUsage: vi.fn(), saveAnalysis: vi.fn() }));
import { takeQuickToolSlot } from '../services/analyzeController';

describe('Quick Tools daily limit', () => {
  it('allows 40 a day per person, then opens again a day later', () => {
    const start = 1_000_000;
    for (let i = 0; i < 40; i++) expect(takeQuickToolSlot('a', start + i)).toBe(true);
    expect(takeQuickToolSlot('a', start + 50)).toBe(false);
    expect(takeQuickToolSlot('b', start + 50)).toBe(true);
    expect(takeQuickToolSlot('a', start + 24 * 60 * 60 * 1000 + 100)).toBe(true);
  });
});
