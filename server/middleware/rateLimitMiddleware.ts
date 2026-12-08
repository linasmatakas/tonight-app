import type { NextFunction, Request, Response } from 'express';

const DEFAULT_MAX_TRACKED_KEYS = 5_000;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
  maxTrackedKeys?: number;
  nowFn?: () => number;
}

function resolveClientKey(req: Request): string {
  const ip = req.ip?.trim();
  if (ip) {
    return ip;
  }
  return req.socket?.remoteAddress?.trim() || 'unknown';
}

function pruneBuckets(buckets: Map<string, RateLimitBucket>, now: number, maxTrackedKeys: number): void {
  if (buckets.size < maxTrackedKeys) {
    return;
  }
  for (const [key, bucket] of buckets) {
    if (now >= bucket.resetAt) {
      buckets.delete(key);
    }
  }
  if (buckets.size >= maxTrackedKeys) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey !== undefined) {
      buckets.delete(oldestKey);
    }
  }
}

/**
 * Creates a bounded in-memory per-IP fixed-window rate limiter middleware.
 * Emits standard `RateLimit-*` and `Retry-After` headers and returns JSON `429` when exceeded.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const {
    windowMs,
    maxRequests,
    message = 'Too many requests. Please try again later.',
    maxTrackedKeys = DEFAULT_MAX_TRACKED_KEYS,
    nowFn = () => Date.now(),
  } = options;

  const buckets = new Map<string, RateLimitBucket>();

  return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
    const now = nowFn();
    const key = resolveClientKey(req);
    const existing = buckets.get(key);

    let bucket: RateLimitBucket;
    if (!existing || now >= existing.resetAt) {
      pruneBuckets(buckets, now, maxTrackedKeys);
      bucket = { count: 1, resetAt: now + windowMs };
      buckets.set(key, bucket);
    } else {
      existing.count += 1;
      bucket = existing;
    }

    const remaining = Math.max(0, maxRequests - bucket.count);
    const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    res.setHeader('RateLimit-Limit', String(maxRequests));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSeconds));

    if (bucket.count > maxRequests) {
      res.setHeader('Retry-After', String(resetSeconds));
      res.status(429).json({
        error: message,
        retryAfter: resetSeconds,
      });
      return;
    }

    next();
  };
}

/** Strictest limiter for email verification code dispatch (5 req / 15 min per IP). */
export const authVerificationRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many verification code requests. Please wait before trying again.',
});

/** Strict limiter for login & registration attempts (15 req / 15 min per IP). */
export const authCredentialsRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many authentication attempts. Please wait before trying again.',
});

/** Strict limiter for AI suggestion generation via Gemini (15 req / 15 min per IP). */
export const aiSuggestionsRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many AI suggestion requests. Please wait a moment and try again.',
});

/** Moderate limiter for geocoding, autocomplete, and walking routes (60 req / 1 min per IP). */
export const placesRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 60,
  message: 'Too many place search requests. Please slow down and try again shortly.',
});
