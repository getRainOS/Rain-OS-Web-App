// api/traffic.ts — counts visits to public pages, and shows the totals to staff.
import express from 'express';
import rateLimit from 'express-rate-limit';
import { staff } from './admin';
import { providerTotals } from '../services/providerUsage';
import { waitlist } from '../services/planInterest';
import { cleanSource, countSite, summarize, trafficRows } from '../services/siteCounts';

export const visitLimiter = rateLimit({ windowMs: 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false, message: { error: 'rate_limit_exceeded' } });

const DAYS = 30;

export function visitHandler(req: express.Request, res: express.Response) {
  const path = req.body?.path;
  if (typeof path !== 'string' || !/^\/[a-z0-9/-]{0,100}$/.test(path)) return res.status(400).json({ error: 'bad_request' });
  countSite('visit', path, cleanSource(req.body?.source));
  return res.status(202).json({ success: true });
}

export async function trafficHandler(req: express.Request, res: express.Response) {
  try {
    if (!(await staff(req, res))) return;
    return res.status(200).json({ success: true, days: DAYS, ...summarize(await trafficRows(DAYS)), waitlist: await waitlist(), providers: await providerTotals() });
  } catch (err) {
    console.error('Reading traffic failed:', err);
    return res.status(500).json({ error: 'internal_server_error', message: 'Could not read the totals.' });
  }
}
