import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const REQUEST_ID_HEADER = 'X-Request-Id';

/**
 * Attaches a short request ID and emits structured timing logs for `/api/*` requests.
 * Never logs request bodies, cookies, or Authorization headers.
 */
export function apiRequestLogger(req: Request, res: Response, next: NextFunction): void {
  if (!req.path.startsWith('/api/')) {
    next();
    return;
  }

  const requestId = crypto.randomUUID().slice(0, 8);
  res.locals.requestId = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);

  const startedAt = performance.now();

  res.on('finish', () => {
    const durationMs = Math.round(performance.now() - startedAt);
    const status = res.statusCode;

    if (process.env.NODE_ENV === 'production') {
      const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
      const entry = JSON.stringify({
        level,
        requestId,
        method: req.method,
        path: req.path,
        status,
        durationMs,
      });
      if (status >= 500) {
        console.error(entry);
      } else if (status >= 400) {
        console.warn(entry);
      } else {
        console.log(entry);
      }
      return;
    }

    if (process.env.NODE_ENV !== 'test') {
      const line = `[API] ${req.method} ${req.path} ${status} ${durationMs}ms (${requestId})`;
      if (status >= 500) {
        console.error(line);
      } else if (status >= 400) {
        console.warn(line);
      } else {
        console.log(line);
      }
    }
  });

  next();
}
