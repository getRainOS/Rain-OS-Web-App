// services/costlyLimiter.ts — a per-user limit for routes that spend paid AI or
// data-provider calls. The general limit is per IP; this one is per API key,
// so one account cannot run up provider costs in a burst even within its plan.
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

export const costlyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: req => {
    // The key alone, not the whole header: "Bearer KEY" and "x KEY" are one person.
    const key = req.headers.authorization?.split(' ')[1];
    return key ? `key:${key}` : `ip:${ipKeyGenerator(req.ip ?? '')}`;
  },
  message: { error: 'Too many checks in a short time. Please wait a minute and try again.' },
});
