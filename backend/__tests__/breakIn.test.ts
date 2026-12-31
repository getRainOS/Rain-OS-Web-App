// Ways in that worked once. Each test is an attack that must keep failing.
import { existsSync, readFileSync } from 'node:fs';
import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { findUserByApiKey, findUserByEmail, getUser } = vi.hoisted(() => ({ findUserByApiKey: vi.fn(), findUserByEmail: vi.fn(), getUser: vi.fn() }));
vi.mock('../services/dbService', () => ({ findUserByApiKey, findUserByEmail, createUser: vi.fn(), updateUser: vi.fn() }));
vi.mock('../services/emailService', () => ({ sendWelcomeEmail: vi.fn(async () => {}) }));
vi.mock('../services/siteCounts', () => ({ cleanSource: () => 'direct', countSite: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { getUser } }) }));

import { catchAsyncErrors, requestFault } from '../services/asyncErrors';
import { creditGate } from '../services/creditGate';
import { isPrivateAddress } from '../services/safeFetch';
import sync from '../api/auth/sync';

beforeEach(() => { vi.clearAllMocks(); });
const errors: express.ErrorRequestHandler = (err, _req, res, _next) => { res.status(requestFault(err)?.status ?? 500).json({}); };

describe('account takeover', () => {
  it('has no routes that hand out reset codes or take old passwords', () => {
    const routes = readFileSync(new URL('../api/index.ts', import.meta.url), 'utf8');
    expect(routes).not.toMatch(/app\.\w+\('[^']*(password-reset|auth\/login|auth\/signup)/);
    expect(existsSync(new URL('../api/auth/password-reset', import.meta.url))).toBe(false);
  });

  it('does not open an account for an email nobody has confirmed', async () => {
    getUser.mockResolvedValue({ data: { user: { id: '1', email: 'support@getrainos.com', email_confirmed_at: null } }, error: null });
    const app = express(); app.post('/sync', sync);
    const res = await request(app).post('/sync').set('Authorization', 'Bearer t');
    expect(res.status).toBe(403);
    expect(findUserByEmail).not.toHaveBeenCalled();
  });
});

describe('spending more than you have', () => {
  const run = async (left: number, sent: number, cost = 1) => {
    findUserByApiKey.mockResolvedValue({ usage: { count: 5 - left, limit: 5 } });
    let ran = 0;
    const app = express();
    app.post('/x', creditGate(cost), async (_req, res) => { ran++; await new Promise(r => setTimeout(r, 80)); res.json({}); });
    const server = app.listen(0);
    const replies = await Promise.all(Array.from({ length: sent }, () => request(server).post('/x').set('Authorization', 'Bearer k')));
    const again = await request(server).post('/x').set('Authorization', 'Bearer k');
    server.close();
    return { ran, refused: replies.filter(r => r.status === 429).length, again: again.status };
  };
  it('runs one check when one analysis is left', async () => {
    expect(await run(1, 10)).toEqual({ ran: 2, refused: 9, again: 200 }); // the second run is the one sent afterwards
  });
  it('lets checks run together when there are enough', async () => {
    expect(await run(5, 4)).toMatchObject({ refused: 0 });
  });
  it('counts tools that cost more than one', async () => {
    expect(await run(5, 3, 3)).toMatchObject({ refused: 2 });
  });
});

describe('stopping the server', () => {
  it('answers with an error when a handler throws, and keeps going', async () => {
    const app = express(); catchAsyncErrors(app);
    app.use(express.json());
    app.post('/boom', async (req, res) => { req.body.content.trim(); res.json({}); });
    app.get('/ok', (_req, res) => { res.json({}); });
    app.use(errors);
    expect((await request(app).post('/boom').send({ content: {} })).status).toBe(500);
    expect((await request(app).post('/boom').set('content-type', 'application/json').send('{bad')).status).toBe(400);
    expect((await request(app).get('/ok')).status).toBe(200);
  });
});

describe('reaching inside addresses', () => {
  it.each(['::ffff:7f00:1', '::ffff:127.0.0.1', '::7f00:1', '64:ff9b::7f00:1', '2002:7f00:1::', '2001::1', '198.18.0.1', 'fd12::1', '::1'])('refuses %s', ip => {
    expect(isPrivateAddress(ip)).toBe(true);
  });
  it.each(['8.8.8.8', '2606:4700::1111', '2001:4860:4860::8888'])('allows %s', ip => {
    expect(isPrivateAddress(ip)).toBe(false);
  });
});
