// services/creditGate.ts — stops one account from starting more checks at once
// than it has analyses left. Each tool looks at the saved count before it runs
// and adds to it after, so without this, fifteen requests sent together would
// all see the same last analysis and all run.
import type express from 'express';
import { findUserByApiKey } from './dbService';

// Analyses being used right now, by API key. In memory: the API runs as one server.
const running = new Map<string, number>();

export function creditGate(cost = 1): express.RequestHandler {
  return async (req, res, next) => {
    const key = req.headers.authorization?.split(' ')[1];
    if (!key) return next();
    // Take a place in line before looking anything up, so two requests can't both be first.
    const ahead = running.get(key) ?? 0;
    running.set(key, ahead + cost);
    res.once('close', () => {
      const left = (running.get(key) ?? cost) - cost;
      if (left > 0) running.set(key, left);
      else running.delete(key);
    });
    if (ahead === 0) return next(); // the tool's own check is enough
    try {
      const user = await findUserByApiKey(key);
      if (user && user.usage.count + ahead + cost > user.usage.limit) {
        return res.status(429).json({ error: 'rate_limit_exceeded', message: "You have checks running that use the analyses you have left. Wait for them to finish, then try again." });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
