import type { NextFunction, Request, Response } from 'express';
import { isProductionAppEnv } from '../utils/appEnv';

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

interface BodyParserSyntaxError extends SyntaxError {
  status?: number;
  type?: string;
}

function isMalformedJsonError(err: unknown): err is BodyParserSyntaxError {
  return (
    err instanceof SyntaxError && 'status' in err && (err as BodyParserSyntaxError).status === 400 && 'body' in err
  );
}

function getRequestId(res: Response): string | undefined {
  return typeof res.locals?.requestId === 'string' ? res.locals.requestId : undefined;
}

/**
 * Returns a consistent JSON 404 for unmatched `/api/*` routes instead of
 * falling through to the SPA HTML handler.
 */
export function apiNotFoundMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.path.startsWith('/api/')) {
    const requestId = getRequestId(res);
    res.status(404).json({
      error: `API route not found: ${req.method} ${req.path}`,
      ...(requestId ? { requestId } : {}),
    });
    return;
  }
  next();
}

/**
 * Global Express error-handling middleware returning consistent JSON errors.
 * Never leaks stack traces or internal error details in production.
 */
export function globalErrorMiddleware(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (res.headersSent) {
    return;
  }

  const requestId = getRequestId(res);

  if (isMalformedJsonError(err)) {
    res.status(400).json({
      error: 'Invalid JSON request body',
      ...(requestId ? { requestId } : {}),
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.message,
      ...(requestId ? { requestId } : {}),
    });
    return;
  }

  const isProd = isProductionAppEnv();
  const errorMessage = err instanceof Error ? err.message : String(err);

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[API Error] ${req.method} ${req.path} (${requestId ?? 'no-req-id'}):`, err);
  }

  res.status(500).json({
    error: isProd ? 'Internal server error' : errorMessage || 'Internal server error',
    ...(requestId ? { requestId } : {}),
  });
}
