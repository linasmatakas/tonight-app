import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { apiNotFoundMiddleware, globalErrorMiddleware, HttpError } from './errorMiddleware';

function createMockRes(requestId?: string) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const res = {
    headersSent: false,
    locals: requestId ? { requestId } : {},
    status,
    json,
  } as unknown as Response;
  return { res, status, json };
}

describe('errorMiddleware', () => {
  const originalEnv = process.env.NODE_ENV;
  const originalAppEnv = process.env.APP_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    if (originalAppEnv === undefined) {
      delete process.env.APP_ENV;
    } else {
      process.env.APP_ENV = originalAppEnv;
    }
  });

  it('returns 404 JSON for unmatched /api/* routes and passes non-API routes through', () => {
    const apiNext = vi.fn() as unknown as NextFunction;
    const { res: apiRes, status: apiStatus, json: apiJson } = createMockRes('abc12345');
    apiNotFoundMiddleware({ method: 'GET', path: '/api/nope' } as Request, apiRes, apiNext);

    expect(apiStatus).toHaveBeenCalledWith(404);
    expect(apiJson).toHaveBeenCalledWith({
      error: 'API route not found: GET /api/nope',
      requestId: 'abc12345',
    });
    expect(apiNext).not.toHaveBeenCalled();

    const pageNext = vi.fn() as unknown as NextFunction;
    const { res: pageRes, status: pageStatus } = createMockRes();
    apiNotFoundMiddleware({ method: 'GET', path: '/activities/1' } as Request, pageRes, pageNext);

    expect(pageStatus).not.toHaveBeenCalled();
    expect(pageNext).toHaveBeenCalledTimes(1);
  });

  it('returns 400 JSON for malformed JSON body syntax errors', () => {
    const { res, status, json } = createMockRes('req-400');
    const malformedErr = Object.assign(new SyntaxError('Unexpected token'), { status: 400, body: '{bad' });
    globalErrorMiddleware(
      malformedErr,
      { method: 'POST', path: '/api/activities' } as Request,
      res,
      vi.fn() as unknown as NextFunction,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: 'Invalid JSON request body',
      requestId: 'req-400',
    });
  });

  it('returns custom status and message for HttpError instances', () => {
    const { res, status, json } = createMockRes('req-409');
    globalErrorMiddleware(
      new HttpError(409, 'Slot already occupied'),
      { method: 'POST', path: '/api/activities' } as Request,
      res,
      vi.fn() as unknown as NextFunction,
    );

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      error: 'Slot already occupied',
      requestId: 'req-409',
    });
  });

  it('hides internal error messages and stack traces in production APP_ENV', () => {
    process.env.NODE_ENV = 'production';
    process.env.APP_ENV = 'production';
    const { res, status, json } = createMockRes('req-500');
    globalErrorMiddleware(
      new Error('SENSITIVE_DB_CONNECTION_STRING'),
      { method: 'GET', path: '/api/activities' } as Request,
      res,
      vi.fn() as unknown as NextFunction,
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: 'Internal server error',
      requestId: 'req-500',
    });
  });

  it('falls back to hiding internal error messages when APP_ENV is unset and NODE_ENV is production', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.APP_ENV;
    const { res, status, json } = createMockRes('req-500-fallback');
    globalErrorMiddleware(
      new Error('SENSITIVE_DB_CONNECTION_STRING'),
      { method: 'GET', path: '/api/activities' } as Request,
      res,
      vi.fn() as unknown as NextFunction,
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: 'Internal server error',
      requestId: 'req-500-fallback',
    });
  });

  it('keeps detailed error messages in development APP_ENV even when NODE_ENV is production', () => {
    process.env.NODE_ENV = 'production';
    process.env.APP_ENV = 'development';
    const { res, status, json } = createMockRes('req-500-dev');
    globalErrorMiddleware(
      new Error('Detailed development failure reason'),
      { method: 'GET', path: '/api/activities' } as Request,
      res,
      vi.fn() as unknown as NextFunction,
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: 'Detailed development failure reason',
      requestId: 'req-500-dev',
    });
  });
});
