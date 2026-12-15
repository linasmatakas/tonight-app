import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { User } from '#shared/types';
import { getStore } from './db';

const BCRYPT_SALT_ROUNDS = 10;
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
export const SESSION_TOUCH_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes
export const SESSION_COOKIE_NAME = 'tonight_session';

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password.trim(), BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(plainPassword: string, storedHash?: string): Promise<boolean> {
  if (!storedHash) {
    return false;
  }
  return await bcrypt.compare(plainPassword.trim(), storedHash);
}

// Generate high-entropy 256-bit cryptographically secure token
export function generateSecureToken(): string {
  return `tok_${randomBytes(32).toString('hex')}`;
}

function readCookieValue(cookieHeader: string | undefined, name: string): string | undefined {
  if (!cookieHeader) {
    return undefined;
  }
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) {
      continue;
    }
    const key = part.slice(0, eqIdx).trim();
    if (key === name) {
      const value = part.slice(eqIdx + 1).trim();
      if (!value) {
        return undefined;
      }
      try {
        return decodeURIComponent(value);
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

/**
 * Extracts a session token strictly from the `HttpOnly` session cookie.
 */
export function extractSessionToken(req: Request): string | undefined {
  return readCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
}

/**
 * Sets an `HttpOnly`, `SameSite=Lax` (`Secure` in production) session cookie.
 */
export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

/**
 * Clears the `HttpOnly` session cookie on logout.
 */
export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}

// Create new persisted session entry with 14-day validity
export async function createSession(userId: number): Promise<string> {
  const { sessions } = getStore();
  const token = generateSecureToken();
  const now = Date.now();
  await sessions.pruneExpired(now);
  await sessions.create(token, {
    userId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
    lastUsedAt: now,
  });
  return token;
}

// Invalidate session on logout and persist removal
export async function invalidateSession(token: string): Promise<boolean> {
  return await getStore().sessions.delete(token);
}

// Authenticate user from HttpOnly session cookie with expiry & sliding refresh
export async function getAuthenticatedUser(req: Request, res?: Response): Promise<User | undefined> {
  const token = extractSessionToken(req);
  if (!token) {
    return undefined;
  }

  const { sessions } = getStore();
  const found = await sessions.getWithUser(token);
  if (!found) {
    return undefined;
  }

  const now = Date.now();
  if (now > found.session.expiresAt) {
    await sessions.delete(token);
    return undefined;
  }

  // Throttle sliding expiration writes to once per 15 minutes of active usage
  if (now - found.session.lastUsedAt >= SESSION_TOUCH_INTERVAL_MS) {
    await sessions.touch(token, now, now + SESSION_TTL_MS);
    if (res) {
      setSessionCookie(res, token);
    }
  }

  return found.user;
}
