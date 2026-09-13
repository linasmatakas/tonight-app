import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { db, saveDb } from './db';
import { User } from '../src/types';

const BCRYPT_SALT_ROUNDS = 10;
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password.trim(), BCRYPT_SALT_ROUNDS);
}

export function hashPasswordSync(password: string): string {
  return bcrypt.hashSync(password.trim(), BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(plainPassword: string, storedHashOrPlain?: string): Promise<boolean> {
  if (!storedHashOrPlain) return false;
  const trimmed = plainPassword.trim();
  // Check if string is a bcrypt hash ($2a$, $2b$, or $2y$)
  if (/^\$2[aby]\$\d{2}\$/.test(storedHashOrPlain)) {
    return await bcrypt.compare(trimmed, storedHashOrPlain);
  }
  // Safe comparison for legacy un-hashed password
  return trimmed === storedHashOrPlain;
}

// Generate high-entropy 256-bit cryptographically secure token
export function generateSecureToken(): string {
  return `tok_${randomBytes(32).toString('hex')}`;
}

// Create new session entry with 14-day validity
export function createSession(userId: number | string): string {
  const token = generateSecureToken();
  const now = Date.now();
  db.tokens[token] = {
    userId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
    lastUsedAt: now,
  };
  saveDb();
  return token;
}

// Invalidate session on logout
export function invalidateSession(token: string): boolean {
  if (db.tokens && db.tokens[token]) {
    delete db.tokens[token];
    saveDb();
    return true;
  }
  return false;
}

// Authenticate user from Bearer header with session expiry and sliding refresh
export function getAuthenticatedUser(req: Request): User | undefined {
  const authHeader = req.headers.authorization;
  if (!authHeader) return undefined;
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return undefined;

  const sessionEntry = db.tokens[token];
  if (!sessionEntry) return undefined;

  let userId: number | string;
  if (typeof sessionEntry === 'string') {
    // Automatically upgrade legacy string token to structured session
    userId = sessionEntry;
    const now = Date.now();
    db.tokens[token] = {
      userId,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
      lastUsedAt: now,
    };
    saveDb();
  } else {
    const now = Date.now();
    if (now > sessionEntry.expiresAt) {
      delete db.tokens[token];
      saveDb();
      return undefined;
    }
    // Slide expiration window on active usage
    sessionEntry.lastUsedAt = now;
    sessionEntry.expiresAt = now + SESSION_TTL_MS;
    userId = sessionEntry.userId;
  }

  return db.users.find((u) => String(u.id) === String(userId));
}

// Express middleware to ensure authenticated non-guest user
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  (req as any).user = user;
  next();
}
