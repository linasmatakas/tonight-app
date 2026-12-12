import type { Request } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AvatarColor, type User } from '#shared/types';
import { getAuthenticatedUser, SESSION_TOUCH_INTERVAL_MS, SESSION_TTL_MS } from './auth';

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
    headers: { authorization: `Bearer ${token}` },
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

    const user = await getAuthenticatedUser(createAuthReq('tok_fresh'));
    expect(user).toEqual(sampleUser);
    expect(mockSessions.touch).not.toHaveBeenCalled();
  });

  it('calls touchSession UPDATE when lastUsedAt exceeds the 15-minute throttle window', async () => {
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

    const user = await getAuthenticatedUser(createAuthReq('tok_stale'));
    expect(user).toEqual(sampleUser);
    expect(mockSessions.touch).toHaveBeenCalledOnce();
    expect(mockSessions.touch).toHaveBeenCalledWith('tok_stale', expect.any(Number), expect.any(Number));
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
