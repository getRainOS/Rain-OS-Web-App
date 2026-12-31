// api/plan-interest.ts — "Get early access" on a paid plan. Uses the email
// already on the account, and tells the Rain OS inbox about each new request.
import express from 'express';
import { findUserByApiKey } from '../services/dbService';
import { escapeHtml, sendEmail } from '../services/emailService';
import { addInterest, PAID_PLANS, plansFor, type PaidPlan } from '../services/planInterest';
import type { ApiError } from '../types';

const INBOX = 'support@getrainos.com';

async function signedIn(req: express.Request, res: express.Response) {
  const h = req.headers.authorization;
  const apiKey = (Array.isArray(h) ? h[0] : h)?.split(' ')[1];
  const user = apiKey ? await findUserByApiKey(apiKey) : null;
  if (!user) res.status(401).json({ error: 'unauthorized', message: 'Sign in first.' } as ApiError);
  return user;
}

export async function mineHandler(req: express.Request, res: express.Response) {
  try {
    const user = await signedIn(req, res);
    if (user) res.status(200).json({ success: true, plans: await plansFor(user.id) });
  } catch (err) {
    console.error('Reading plan interest failed:', err);
    res.status(500).json({ error: 'internal_server_error', message: 'Could not load your requests.' } as ApiError);
  }
}

export async function joinHandler(req: express.Request, res: express.Response) {
  try {
    const user = await signedIn(req, res);
    if (!user) return;
    const plan = req.body?.plan as PaidPlan;
    if (!PAID_PLANS.includes(plan)) return res.status(400).json({ error: 'bad_request', message: 'Choose Pro or Business.' } as ApiError);
    const isNew = await addInterest(user.id, plan);
    if (isNew) {
      sendEmail(INBOX, `Early access: ${plan === 'pro' ? 'Pro' : 'Business'}`, `<p>${escapeHtml(user.email)} asked for early access to the ${plan === 'pro' ? 'Pro' : 'Business'} plan.</p>`)
        .catch(err => console.error('Early access notice failed:', err));
    }
    return res.status(200).json({ success: true, plans: await plansFor(user.id) });
  } catch (err) {
    console.error('Saving plan interest failed:', err);
    return res.status(500).json({ error: 'internal_server_error', message: 'Could not add you to the list. Please try again.' } as ApiError);
  }
}
