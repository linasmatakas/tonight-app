import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { User } from '#shared/types';
import { db, saveDb } from './db';

const BCRYPT_SALT_ROUNDS = 10;
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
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
      return value ? decodeURIComponent(value) : undefined;
    }
  }
  return undefined;
}

/**
 * Extracts a session token from either the `Authorization: Bearer` header
 * or the `HttpOnly` session cookie.
 */
export function extractSessionToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (bearer) {
      return bearer;
    }
  }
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

function pruneExpiredSessions(now: number): void {
  for (const [key, entry] of Object.entries(db.tokens)) {
    if (now > entry.expiresAt) {
      delete db.tokens[key];
    }
  }
}

// Create new persisted session entry with 14-day validity
export function createSession(userId: number): string {
  const token = generateSecureToken();
  const now = Date.now();
  pruneExpiredSessions(now);
  db.tokens[token] = {
    userId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
    lastUsedAt: now,
  };
  saveDb();
  return token;
}

// Invalidate session on logout and persist removal
export function invalidateSession(token: string): boolean {
  if (db.tokens && db.tokens[token]) {
    delete db.tokens[token];
    saveDb();
    return true;
  }
  return false;
}

// Authenticate user from Bearer header or HttpOnly cookie with expiry & sliding refresh
export function getAuthenticatedUser(req: Request): User | undefined {
  const token = extractSessionToken(req);
  if (!token) {
    return undefined;
  }

  const sessionEntry = db.tokens[token];
  if (!sessionEntry) {
    return undefined;
  }

  const now = Date.now();
  if (now > sessionEntry.expiresAt) {
    delete db.tokens[token];
    saveDb();
    return undefined;
  }

  // Slide expiration window on active usage
  sessionEntry.lastUsedAt = now;
  sessionEntry.expiresAt = now + SESSION_TTL_MS;

  return db.users.find((u) => u.id === sessionEntry.userId);
}
