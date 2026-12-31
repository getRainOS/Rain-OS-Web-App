// services/payments.ts — the switch for taking money. Open only when it is
// turned on and Stripe has a live key, so test cards can never buy a plan.
import type { ApiError } from '../types';

export function paymentsOpen(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.PAYMENTS_OPEN === 'true' && /^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY || '');
}

export const PAYMENTS_CLOSED: ApiError = {
  error: 'payments_closed',
  message: "Paid plans aren't open yet. Ask for early access and we'll email you when they are.",
};
