import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { extractSessionToken, SESSION_COOKIE_NAME } from '../auth';
import { isOriginAllowed, securityHeadersMiddleware, strictCorsMiddleware } from './securityMiddleware';

function createMockRes() {
  const headers = new Map<string, string>();
  const json = vi.fn();
  const end = vi.fn();
  const status = vi.fn().mockReturnValue({ json, end });
  const res = {
    setHeader: vi.fn((name: string, value: string) => {
      headers.set(name.toLowerCase(), value);
    }),
    status,
    json,
    end,
  } as unknown as Response;
  return { res, headers, status, json, end };
}

describe('securityMiddleware & session extraction', () => {
  const originalEnv = process.env.NODE_ENV;
  const originalCors = process.env.CORS_ALLOWED_ORIGINS;
  const originalAppUrl = process.env.APP_URL;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    process.env.CORS_ALLOWED_ORIGINS = originalCors;
    process.env.APP_URL = originalAppUrl;
  });

  it('sets hardened security headers and enables HSTS only in production', () => {
    process.env.NODE_ENV = 'development';
    const dev = createMockRes();
    const nextDev = vi.fn() as unknown as NextFunction;
    securityHeadersMiddleware({} as Request, dev.res, nextDev);

    expect(dev.headers.get('x-content-type-options')).toBe('nosniff');
    expect(dev.headers.get('x-frame-options')).toBe('SAMEORIGIN');
    expect(dev.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(dev.headers.has('strict-transport-security')).toBe(false);
    expect(nextDev).toHaveBeenCalledTimes(1);

    process.env.NODE_ENV = 'production';
    const prod = createMockRes();
    securityHeadersMiddleware({} as Request, prod.res, vi.fn() as unknown as NextFunction);
    expect(prod.headers.get('strict-transport-security')).toContain('max-age=');
  });

  it('enforces strict CORS allowlist in production while allowing localhost in dev', () => {
    process.env.CORS_ALLOWED_ORIGINS = 'https://tonight.example.com';
    process.env.APP_URL = 'https://app.tonight.example.com';

    expect(isOriginAllowed('http://localhost:3000', false)).toBe(true);
    expect(isOriginAllowed('http://localhost:3000', true)).toBe(false);
    expect(isOriginAllowed('https://tonight.example.com', true)).toBe(true);
    expect(isOriginAllowed('https://app.tonight.example.com', true)).toBe(true);
    expect(isOriginAllowed('https://evil.example.com', true)).toBe(false);

    process.env.NODE_ENV = 'production';
    const blocked = createMockRes();
    strictCorsMiddleware(
      { method: 'OPTIONS', path: '/api/activities', headers: { origin: 'https://evil.example.com' } } as Request,
      blocked.res,
      vi.fn() as unknown as NextFunction,
    );
    expect(blocked.status).toHaveBeenCalledWith(403);

    const allowed = createMockRes();
    strictCorsMiddleware(
      { method: 'OPTIONS', path: '/api/activities', headers: { origin: 'https://tonight.example.com' } } as Request,
      allowed.res,
      vi.fn() as unknown as NextFunction,
    );
    expect(allowed.headers.get('access-control-allow-origin')).toBe('https://tonight.example.com');
    expect(allowed.headers.get('access-control-allow-credentials')).toBe('true');
    expect(allowed.status).toHaveBeenCalledWith(204);
  });

  it('extracts session tokens from Bearer header or HttpOnly session cookie', () => {
    const bearerReq = { headers: { authorization: 'Bearer tok_from_header' } } as Request;
    const cookieReq = { headers: { cookie: `other=1; ${SESSION_COOKIE_NAME}=tok_from_cookie` } } as Request;

    expect(extractSessionToken(bearerReq)).toBe('tok_from_header');
    expect(extractSessionToken(cookieReq)).toBe('tok_from_cookie');
  });
});
