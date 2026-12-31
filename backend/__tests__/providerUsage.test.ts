import { describe, it, expect, vi, beforeEach } from 'vitest';
const query = vi.fn();
const sendEmail = vi.fn(async (..._a: unknown[]) => {});
vi.mock('../services/db', () => ({ pool: { query: (...a: unknown[]) => query(...a) } }));
vi.mock('../services/emailService', () => ({ sendEmail: (...a: unknown[]) => sendEmail(...a) }));
import { alertLevel, checkProviderUsage } from '../services/providerUsage';

beforeEach(() => { query.mockReset(); sendEmail.mockReset(); });
const today = (row: object) => query.mockResolvedValueOnce({ rows: [{ provider: 'cloro', calls: 0, cost: 0, alert_level: 0, average: 0, ...row }] }).mockResolvedValue({ rows: [] });

describe('usage alert', () => {
  it('stays quiet on small days and compares busy ones with the past week', () => {
    expect(alertLevel('cloro', 59, 0)).toBe(0);
    expect(alertLevel('cloro', 60, 0)).toBe(1);
    expect(alertLevel('cloro', 180, 0)).toBe(2);
    expect(alertLevel('cloro', 200, 100)).toBe(0);
    expect(alertLevel('cloro', 300, 100)).toBe(1);
  });
  it('emails once per level', async () => {
    today({ calls: 80, average: 10, cost: 1.5 });
    expect(await checkProviderUsage()).toBe(1);
    expect(sendEmail.mock.calls[0][0]).toBe('support@getrainos.com');
    expect(String(sendEmail.mock.calls[0][2])).toMatch(/80 paid calls[\s\S]*about 10[\s\S]*\$1\.50/);
    query.mockReset(); today({ calls: 90, average: 10, alert_level: 1 });
    expect(await checkProviderUsage()).toBe(0);
    query.mockReset(); today({ calls: 200, average: 10, alert_level: 1 });
    expect(await checkProviderUsage()).toBe(1);
    expect(String(sendEmail.mock.calls[1][1])).toMatch(/^Urgent/);
  });
  it('tries again later when the email fails', async () => {
    today({ calls: 80 });
    sendEmail.mockRejectedValueOnce(new Error('down'));
    await expect(checkProviderUsage()).rejects.toThrow('down');
    expect(query).toHaveBeenCalledTimes(1);
  });
});
