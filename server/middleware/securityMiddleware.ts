import type { NextFunction, Request, Response } from 'express';

const LOCALHOST_ORIGIN_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function parseAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const rawList = [process.env.CORS_ALLOWED_ORIGINS ?? '', process.env.APP_URL ?? ''].join(',');
  for (const entry of rawList.split(',')) {
    const trimmed = entry.trim().replace(/\/+$/, '');
    if (trimmed && /^https?:\/\//i.test(trimmed)) {
      origins.add(trimmed.toLowerCase());
    }
  }
  return origins;
}

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '').toLowerCase();
}

function isSameOriginRequest(req: Request, origin: string): boolean {
  const host = req.headers.host?.trim();
  if (!host || !req.protocol) {
    return false;
  }
  return normalizeOrigin(origin) === `${req.protocol.toLowerCase()}://${host.toLowerCase()}`;
}

export function isOriginAllowed(origin: string | undefined, isProduction: boolean): boolean {
  if (!origin) {
    return true;
  }
  const normalized = normalizeOrigin(origin);
  if (!isProduction && LOCALHOST_ORIGIN_PATTERN.test(normalized)) {
    return true;
  }
  return parseAllowedOrigins().has(normalized);
}

/**
 * Sets hardened HTTP security headers on every response (Helmet-equivalent defaults
 * tuned for Leaflet tiles, Storybook iframes, and geolocation).
 */
export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');

  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  next();
}

/**
 * Strict origin-based CORS middleware for `/api/*` routes.
 * Allows configured `CORS_ALLOWED_ORIGINS` / `APP_URL` origins (plus localhost in dev).
 */
export function strictCorsMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!req.path.startsWith('/api/')) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (!origin || isSameOriginRequest(req, origin)) {
    next();
    return;
  }

  const isProd = process.env.NODE_ENV === 'production';
  const allowed = isOriginAllowed(origin, isProd);
  res.setHeader('Vary', 'Origin');

  if (!allowed) {
    if (req.method === 'OPTIONS' || STATE_CHANGING_METHODS.has(req.method)) {
      res.status(403).json({ error: 'Origin not allowed by CORS policy' });
      return;
    }
    next();
    return;
  }

  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
}
