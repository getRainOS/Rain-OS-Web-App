// api/auth/sync.ts
import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { findUserByEmail, createUser, updateUser } from '../../services/dbService';
import { sendWelcomeEmail } from '../../services/emailService';
import { cleanSource, countSite } from '../../services/siteCounts';
import type { User, ApiError } from '../../types';

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // It's acceptable to log this error but the handler will fail if called
  console.error("Supabase credentials missing in backend environment.");
}

const supabase = createClient(supabaseUrl!, supabaseAnonKey!);

export default async function handler(req: express.Request, res: express.Response) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'unauthorized', message: 'Missing or invalid Authorization header.' } as ApiError);
    }

    const token = authHeader.split(' ')[1];

    // Verify token with Supabase
    const { data: { user: supabaseUser }, error: supabaseError } = await supabase.auth.getUser(token);

    if (supabaseError || !supabaseUser || !supabaseUser.email) {
      console.error('Supabase token verification failed:', supabaseError);
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid authentication token.' } as ApiError);
    }

    // The email decides whose account opens, so it has to be proven first.
    if (!supabaseUser.email_confirmed_at) {
      return res.status(403).json({ error: 'email_not_confirmed', message: 'Please confirm your email before logging in. Check your inbox for the confirmation link.' } as ApiError);
    }

    const email = supabaseUser.email;
    const googleId = supabaseUser.app_metadata?.provider === 'google' ? supabaseUser.id : undefined; // Supabase User ID isn't exactly Google ID, but it's the stable ID for Supabase.
    // Google's OAuth profile, as Supabase mirrors it — used so the dashboard
    // greeting can show a real name instead of guessing one from the email.
    const providerName: string | undefined =
      supabaseUser.user_metadata?.full_name || supabaseUser.user_metadata?.name || undefined;

    // Find or Create User in Local DB
    let user = await findUserByEmail(email);
    let isNewUser = false;

    if (!user) {
      try {
        // Create new user. Google already verified this email, so it's confirmed immediately.
        user = await createUser(email, undefined, googleId, { emailConfirmed: true, name: providerName });
        isNewUser = true;
        countSite('signup', 'account', cleanSource(req.body?.source));

      } catch (createError: any) {
        // Handle Race Condition: If user was created by another parallel request
        if (createError.code === '23505' || createError.message?.includes('users_email_key')) {
           user = await findUserByEmail(email);
           if (!user) {
             throw new Error('Failed to recover from race condition: User not found after duplicate error.');
           }
        } else {
          throw createError;
        }
      }
    } else if (!user.name && providerName) {
      // Existing user signed in via Google again and we now have a name we
      // didn't before (e.g. they originally signed up with email/password) —
      // backfill it.
      user = await updateUser(user.id, { name: providerName }) ?? user;
    }

    if (isNewUser) {
      sendWelcomeEmail(user.email).catch((err) => console.error('Welcome email failed:', err));
    }

    // Return the API Key in the same format as the legacy login
    const clientSafeUser: Partial<User> & { apiKey: string } = {
        id: user.id,
        email: user.email,
        name: user.name,
        apiKey: user.apiKey,
        subscriptionStatus: user.subscriptionStatus,
        stripePriceId: user.stripePriceId,
        stripeCustomerId: user.stripeCustomerId,
        usage: user.usage,
        createdAt: user.createdAt,
    };

    return res.status(200).json(clientSafeUser);

  } catch (error) {
    console.error('Account sync failed:', error);
    return res.status(500).json({ error: 'internal_server_error', message: 'We could not sign you in just now. Please try again.' } as ApiError);
  }
}
