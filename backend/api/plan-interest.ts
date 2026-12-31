// api/plan-interest.ts — "Get early access" on a paid plan. Uses the email
// already on the account, and tells the Rain OS inbox about each new request.
import express from 'express';
import { findUserByApiKey } from '../services/dbService';
import { escapeHtml, sendEmail } from '../services/emailService';
import { FOUNDER_DAYS, founderStatus, grantFounderMonth } from '../services/founderMonths';
import { addInterest, PAID_PLANS, plansFor, type PaidPlan } from '../services/planInterest';
import type { ApiError } from '../types';

const INBOX = 'support@getrainos.com';

// The notice carries a ready-written email, so replying takes one tap.
function noticeHtml(email: string, plan: PaidPlan, granted: boolean): string {
  const body = `Hi,

Thanks for asking for early access to Rain OS. ${granted ? `I've turned on Pro for you, free for ${FOUNDER_DAYS} days. No card, and nothing to cancel.` : "I'll email you when paid plans open."}

I'm building this on my own, so your answers decide what I work on next. Could you reply to these three? One line each is plenty.

1. What were you hoping Rain OS would help you with?
2. What confused you, or was missing?
3. What would feel like a fair monthly price?

Thank you,`;
  const mailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('Your early access to Rain OS')}&body=${encodeURIComponent(body)}`;
  return `<p><strong>${escapeHtml(email)}</strong> asked for early access to ${plan === 'pro' ? 'Pro' : 'Business'}.</p>
<p>${granted ? `They got a free month of Pro, and it's already on.` : 'No free month this time: the places are taken, or they already had one or a paid plan.'}</p>
<p><a href="${mailto}">Write to them</a> (the email is ready; add your name)</p>`;
}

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
    if (user) res.status(200).json({ success: true, plans: await plansFor(user.id), ...(await founderStatus(user.id)) });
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
    const granted = await grantFounderMonth(user.id);
    if (isNew || granted) {
      sendEmail(INBOX, `Early access: ${plan === 'pro' ? 'Pro' : 'Business'}`, noticeHtml(user.email, plan, granted))
        .catch(err => console.error('Early access notice failed:', err));
    }
    return res.status(200).json({ success: true, plans: await plansFor(user.id), ...(await founderStatus(user.id)) });
  } catch (err) {
    console.error('Saving plan interest failed:', err);
    return res.status(500).json({ error: 'internal_server_error', message: 'Could not add you to the list. Please try again.' } as ApiError);
  }
}
