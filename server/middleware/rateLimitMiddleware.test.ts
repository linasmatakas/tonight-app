import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { createRateLimiter } from './rateLimitMiddleware';

function createMockReq(ip = '203.0.113.10'): Request {
  return {
    ip,
    socket: { remoteAddress: ip },
  } as unknown as Request;
}

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown;

  const res = {
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
      return res;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
      return res;
    },
  } as unknown as Response;

  return {
    res,
    getHeaders: () => headers,
    getStatus: () => statusCode,
    getBody: () => body,
  };
}

function createMockNext() {
  return vi.fn() as unknown as NextFunction;
}

describe('createRateLimiter', () => {
  it('allows requests up to maxRequests and returns 429 JSON with Retry-After once exceeded', () => {
    let now = 1_000_000;
    const limiter = createRateLimiter({
      windowMs: 60_000,
      maxRequests: 2,
      message: 'Slow down!',
      nowFn: () => now,
    });

    // Request 1: allowed
    const r1 = createMockRes();
    const next1 = createMockNext();
    limiter(createMockReq(), r1.res, next1);
    expect(next1).toHaveBeenCalledOnce();
    expect(r1.getHeaders()['ratelimit-limit']).toBe('2');
    expect(r1.getHeaders()['ratelimit-remaining']).toBe('1');

    // Request 2: allowed (remaining 0)
    const r2 = createMockRes();
    const next2 = createMockNext();
    limiter(createMockReq(), r2.res, next2);
    expect(next2).toHaveBeenCalledOnce();
    expect(r2.getHeaders()['ratelimit-remaining']).toBe('0');

    // Request 3: blocked with 429
    const r3 = createMockRes();
    const next3 = createMockNext();
    limiter(createMockReq(), r3.res, next3);
    expect(next3).not.toHaveBeenCalled();
    expect(r3.getStatus()).toBe(429);
    expect(r3.getHeaders()['retry-after']).toBe('60');
    expect(r3.getBody()).toEqual({ error: 'Slow down!', retryAfter: 60 });

    // Window expires -> allowed again
    now += 60_001;
    const r4 = createMockRes();
    const next4 = createMockNext();
    limiter(createMockReq(), r4.res, next4);
    expect(next4).toHaveBeenCalledOnce();
    expect(r4.getHeaders()['ratelimit-remaining']).toBe('1');
  });

  it('tracks separate IPs independently and bounds tracked keys', () => {
    const limiter = createRateLimiter({
      windowMs: 60_000,
      maxRequests: 1,
      maxTrackedKeys: 2,
    });

    const nextA = createMockNext();
    limiter(createMockReq('198.51.100.1'), createMockRes().res, nextA);
    expect(nextA).toHaveBeenCalledOnce();

    const nextB = createMockNext();
    limiter(createMockReq('198.51.100.2'), createMockRes().res, nextB);
    expect(nextB).toHaveBeenCalledOnce();

    // Third IP triggers eviction without throwing
    const nextC = createMockNext();
    limiter(createMockReq('198.51.100.3'), createMockRes().res, nextC);
    expect(nextC).toHaveBeenCalledOnce();
  });
});
