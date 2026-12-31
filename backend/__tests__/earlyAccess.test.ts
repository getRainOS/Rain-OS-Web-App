import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import { paymentsOpen } from '../services/payments';

const store = new Map<string, string[]>();
const findUserByApiKey = vi.fn();
const sendEmail = vi.fn(async () => {});
const createCheckoutSession = vi.fn();
const createPortalSession = vi.fn();
const handleWebhookEvent = vi.fn();
const grantFounderMonth = vi.fn(async () => true);
vi.mock('../services/founderMonths', () => ({
  FOUNDER_DAYS: 30, grantFounderMonth: () => grantFounderMonth(), founderStatus: async () => ({ founder: { active: true, placesLeft: 19 } }),
}));
vi.mock('../services/dbService', () => ({ findUserByApiKey: (...a: unknown[]) => findUserByApiKey(...a) }));
vi.mock('../services/emailService', () => ({ sendEmail: (...a: unknown[]) => (sendEmail as any)(...a), escapeHtml: (s: string) => s }));
vi.mock('../services/stripeService', () => ({
  createCheckoutSession: (...a: unknown[]) => createCheckoutSession(...a), createPortalSession: (...a: unknown[]) => createPortalSession(...a),
  handleWebhookEvent: (...a: unknown[]) => handleWebhookEvent(...a),
  stripe: { webhooks: { constructEvent: () => ({ type: 'checkout.session.completed' }) } },
}));
vi.mock('../services/db', () => ({ pool: { query: async (sql: string, [id, plan]: string[]) => {
  const plans = store.get(id) || [];
  if (sql.startsWith('INSERT')) { if (plans.includes(plan)) return { rowCount: 0, rows: [] }; store.set(id, [...plans, plan]); return { rowCount: 1, rows: [] }; }
  return { rowCount: plans.length, rows: plans.map(p => ({ plan: p })) };
} } }));

let app: express.Express;
beforeAll(async () => {
  const { joinHandler, mineHandler } = await import('../api/plan-interest');
  app = express();
  app.use(express.json());
  app.get('/i', mineHandler); app.post('/i', joinHandler);
  app.post('/checkout', (await import('../api/stripe/create-checkout-session')).default);
  app.post('/portal', (await import('../api/stripe/create-portal-session')).default);
  app.post('/webhook', (await import('../api/stripe/webhook')).default);
});
beforeEach(() => {
  vi.clearAllMocks(); store.clear(); vi.unstubAllEnvs();
  findUserByApiKey.mockResolvedValue({ id: 'u1', email: 'a@b.co' });
});
const post = (path: string, body: object = {}) => request(app).post(path).set('Authorization', 'Bearer k').send(body);

describe('early access', () => {
  it('adds a signed-in person once and sends one notice', async () => {
    const first = await post('/i', { plan: 'pro' });
    expect(first.body).toMatchObject({ plans: ['pro'], founder: { active: true } });
    grantFounderMonth.mockResolvedValue(false);
    expect((await post('/i', { plan: 'pro' })).body.plans).toEqual(['pro']);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect((sendEmail.mock.calls as any)[0][0]).toBe('support@getrainos.com');
    const html = (sendEmail.mock.calls as any)[0][2];
    expect(html).toContain('mailto:a%40b.co');
    expect(decodeURIComponent(html)).toContain("I've turned on Pro for you, free for 30 days");
    expect(decodeURIComponent(html)).toContain('What would feel like a fair monthly price?');
  });
  it('needs an account and a real plan', async () => {
    expect((await post('/i', { plan: 'gold' })).status).toBe(400);
    findUserByApiKey.mockResolvedValue(null);
    expect((await post('/i', { plan: 'pro' })).status).toBe(401);
    expect(store.size).toBe(0);
  });
});

describe('payments switch', () => {
  it('opens only when turned on with a live key', () => {
    expect(paymentsOpen({} as any)).toBe(false);
    expect(paymentsOpen({ PAYMENTS_OPEN: 'true', STRIPE_SECRET_KEY: 'sk_test_x' } as any)).toBe(false);
    expect(paymentsOpen({ STRIPE_SECRET_KEY: 'sk_live_x' } as any)).toBe(false);
    expect(paymentsOpen({ PAYMENTS_OPEN: 'true', STRIPE_SECRET_KEY: 'sk_live_x' } as any)).toBe(true);
  });
  it('refuses checkout and billing, and ignores Stripe events, while closed', async () => {
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'x');
    expect((await post('/checkout', { priceId: 'p' })).body.error).toBe('payments_closed');
    expect((await post('/portal')).status).toBe(503);
    expect((await post('/webhook').set('stripe-signature', 's')).body.ignored).toBe(true);
    expect(createCheckoutSession).not.toHaveBeenCalled();
    expect(createPortalSession).not.toHaveBeenCalled();
    expect(handleWebhookEvent).not.toHaveBeenCalled();
  });
  it('works normally once open', async () => {
    vi.stubEnv('PAYMENTS_OPEN', 'true'); vi.stubEnv('STRIPE_SECRET_KEY', 'sk_live_x'); vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'x');
    createCheckoutSession.mockResolvedValue({ kind: 'checkout', url: 'https://pay' });
    expect((await post('/checkout', { priceId: 'p' })).body.url).toBe('https://pay');
    await post('/webhook').set('stripe-signature', 's');
    expect(handleWebhookEvent).toHaveBeenCalledTimes(1);
  });
});
