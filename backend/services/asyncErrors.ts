// services/asyncErrors.ts — Express 4 ignores errors thrown inside async
// handlers, and Node then stops the whole server. This sends them to the
// app's error handler, so one bad request gets one error reply.
import type express from 'express';

const METHODS = ['get', 'post', 'patch', 'put', 'delete'] as const;

export function catchAsyncErrors(app: express.Express): void {
  for (const method of METHODS) {
    const original = (app as any)[method].bind(app);
    (app as any)[method] = (path: any, ...handlers: any[]) => handlers.length === 0
      ? original(path) // app.get('setting') reads a setting
      : original(path, ...handlers.map(h => typeof h !== 'function' ? h
        : (req: express.Request, res: express.Response, next: express.NextFunction) => {
          try {
            Promise.resolve(h(req, res, next)).catch(next);
          } catch (err) {
            next(err);
          }
        }));
  }
}

// What to tell someone whose request we couldn't read. Null for our own faults.
export function requestFault(err: any): { status: number; message: string } | null {
  if (err?.type === 'entity.too.large') return { status: 413, message: 'That is too much text for one request.' };
  if (err?.type === 'entity.parse.failed' || err instanceof URIError) return { status: 400, message: "We couldn't read that request." };
  if (typeof err?.status === 'number' && err.status >= 400 && err.status < 500) return { status: err.status, message: "We couldn't read that request." };
  return null;
}
