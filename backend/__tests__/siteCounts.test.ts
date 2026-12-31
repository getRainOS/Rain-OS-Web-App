import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';
const query = vi.fn();
const findUserByApiKey = vi.fn();
vi.mock('../services/db', () => ({ pool: { query: (...a: unknown[]) => query(...a) } }));
vi.mock('../services/dbService', () => ({ findUserByApiKey: (...a: unknown[]) => findUserByApiKey(...a) }));
vi.mock('../services/testAccountSeed', () => ({ previewReset: vi.fn(), startReset: vi.fn(), startRetry: vi.fn(), job: {}, TEST_EMAIL: 'x' }));

let app: express.Express;
beforeAll(async () => {
  const { visitHandler, trafficHandler } = await import('../api/traffic');
  app = express();
  app.use(express.json());
  app.post('/visit', visitHandler);
  app.get('/traffic', trafficHandler);
});
beforeEach(() => { query.mockReset().mockResolvedValue({ rows: [] }); findUserByApiKey.mockReset(); });

describe('site counts', () => {
  it('counts a public page visit with its source', async () => {
    expect((await request(app).post('/visit').send({ path: '/ai-check', source: 'Reddit' })).status).toBe(202);
    expect(query.mock.calls[0][1]).toEqual(['visit', '/ai-check', 'reddit']);
  });
  it('refuses odd paths and replaces odd sources', async () => {
    expect((await request(app).post('/visit').send({ path: '/x?email=a@b.c' })).status).toBe(400);
    await request(app).post('/visit').send({ path: '/', source: '<script>' });
    expect(query.mock.calls[0][1]).toEqual(['visit', '/', 'direct']);
  });
  it('still answers when counting fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    query.mockRejectedValue(new Error('down'));
    expect((await request(app).post('/visit').send({ path: '/' })).status).toBe(202);
  });
  it('shows totals to staff only', async () => {
    expect((await request(app).get('/traffic')).status).toBe(401);
    findUserByApiKey.mockResolvedValue({ email: 'someone@else.com' });
    expect((await request(app).get('/traffic').set('Authorization', 'Bearer k')).status).toBe(403);
    findUserByApiKey.mockResolvedValue({ email: 'support@getrainos.com' });
    query.mockResolvedValue({ rows: [
      { kind: 'visit', label: '/', source: 'x', total: 9 }, { kind: 'visit', label: '/ai-check', source: 'reddit', total: 5 },
      { kind: 'check', label: 'empty', source: 'reddit', total: 2 }, { kind: 'check', label: 'readable', source: 'reddit', total: 1 },
      { kind: 'signup', label: 'account', source: 'reddit', total: 1 },
    ] });
    const { body } = await request(app).get('/traffic').set('Authorization', 'Bearer k');
    expect(body.sources[0]).toEqual({ source: 'reddit', visits: 5, checks: 3, signups: 1 });
    expect(body.pages[0]).toEqual({ path: '/', visits: 9 });
  });
});
