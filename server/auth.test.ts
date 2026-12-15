import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AvatarColor, type User } from '#shared/types';
import {
  extractSessionToken,
  getAuthenticatedUser,
  SESSION_COOKIE_NAME,
  SESSION_TOUCH_INTERVAL_MS,
  SESSION_TTL_MS,
} from './auth';

const mockSessions = {
  getWithUser: vi.fn(),
  touch: vi.fn(),
  delete: vi.fn(),
};

vi.mock('./db', () => ({
  getStore: () => ({ sessions: mockSessions }),
}));

const sampleUser: User = {
  id: 7,
  email: 'owl@example.com',
  anonymousAlias: 'Neon Owl #12',
  useAlias: true,
  isGuest: false,
  avatarColor: AvatarColor.VIOLET,
  location: {
    city: 'New York',
    region: 'New York',
    country: 'United States',
    displayName: 'New York, United States',
    lat: 40.7128,
    lng: -74.006,
  },
  notificationsEnabled: false,
  createdAt: new Date('2026-12-08T00:00:00.000Z'),
};

function createAuthReq(token: string): Request {
  return {
    headers: { cookie: `${SESSION_COOKIE_NAME}=${token}` },
  } as unknown as Request;
}

describe('getAuthenticatedUser session touch throttling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('skips touchSession UPDATE when lastUsedAt is within the 15-minute throttle window', async () => {
    const now = Date.now();
    mockSessions.getWithUser.mockResolvedValue({
      session: {
        userId: sampleUser.id,
        createdAt: now - 60_000,
        lastUsedAt: now - 60_000,
        expiresAt: now + SESSION_TTL_MS,
      },
      user: sampleUser,
    });

    const mockRes = { cookie: vi.fn() } as unknown as Response;
    const user = await getAuthenticatedUser(createAuthReq('tok_fresh'), mockRes);
    expect(user).toEqual(sampleUser);
    expect(mockSessions.touch).not.toHaveBeenCalled();
    expect(mockRes.cookie).not.toHaveBeenCalled();
  });

  it('calls touchSession UPDATE and slides the session cookie when lastUsedAt exceeds the 15-minute throttle window', async () => {
    const now = Date.now();
    mockSessions.getWithUser.mockResolvedValue({
      session: {
        userId: sampleUser.id,
        createdAt: now - SESSION_TOUCH_INTERVAL_MS - 5_000,
        lastUsedAt: now - SESSION_TOUCH_INTERVAL_MS - 5_000,
        expiresAt: now + SESSION_TTL_MS,
      },
      user: sampleUser,
    });

    const mockRes = { cookie: vi.fn() } as unknown as Response;
    const user = await getAuthenticatedUser(createAuthReq('tok_stale'), mockRes);
    expect(user).toEqual(sampleUser);
    expect(mockSessions.touch).toHaveBeenCalledOnce();
    expect(mockSessions.touch).toHaveBeenCalledWith('tok_stale', expect.any(Number), expect.any(Number));
    expect(mockRes.cookie).toHaveBeenCalledWith(
      SESSION_COOKIE_NAME,
      'tok_stale',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', maxAge: SESSION_TTL_MS, path: '/' }),
    );
  });

  it('returns undefined instead of throwing when the session cookie contains malformed percent-encoding', () => {
    const malformedReq = {
      headers: { cookie: `${SESSION_COOKIE_NAME}=%E0%A4%A` },
    } as unknown as Request;
    expect(extractSessionToken(malformedReq)).toBeUndefined();
  });

  it('deletes expired session and returns undefined', async () => {
    const now = Date.now();
    mockSessions.getWithUser.mockResolvedValue({
      session: {
        userId: sampleUser.id,
        createdAt: now - SESSION_TTL_MS - 10_000,
        lastUsedAt: now - SESSION_TTL_MS - 10_000,
        expiresAt: now - 1,
      },
      user: sampleUser,
    });

    const user = await getAuthenticatedUser(createAuthReq('tok_expired'));
    expect(user).toBeUndefined();
    expect(mockSessions.delete).toHaveBeenCalledWith('tok_expired');
    expect(mockSessions.touch).not.toHaveBeenCalled();
  });
});
