import { timingSafeEqual } from 'crypto';
import { AuthErrorCode, VerificationPurpose } from '#shared/types';
import type { VerificationRecord } from '../types';

export const OTP_MAX_ATTEMPTS = 3;
export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_SEND_COOLDOWN_MS = 60 * 1000;
export const OTP_HOURLY_WINDOW_MS = 60 * 60 * 1000;
export const OTP_MAX_SENDS_PER_HOUR = 5;
export const OTP_MAX_STORE_ENTRIES = 10_000;

export interface VerificationCodeStoreOptions {
  maxAttempts?: number;
  ttlMs?: number;
  cooldownMs?: number;
  hourlyWindowMs?: number;
  maxSendsPerHour?: number;
  maxEntries?: number;
}

export type SendLimitResult = { ok: true; key: string } | { ok: false; retryAfter: number; error: string };

export type VerificationCheckResult = { ok: true; key: string } | { ok: false; error: string; code: AuthErrorCode };

function getVerificationKey(email: string, purpose: VerificationPurpose): string {
  return `${purpose}:${email.trim().toLowerCase()}`;
}

function safeCompareCode(submitted: string, expected: string): boolean {
  const submittedBuf = Buffer.from(submitted, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (submittedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(submittedBuf, expectedBuf);
}

function evictOldestIfOverCap<V>(map: Map<string, V>, maxEntries: number): void {
  while (map.size >= maxEntries) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    map.delete(oldestKey);
  }
}

export function createVerificationCodeStore(options: VerificationCodeStoreOptions = {}) {
  const maxAttempts = options.maxAttempts ?? OTP_MAX_ATTEMPTS;
  const ttlMs = options.ttlMs ?? OTP_TTL_MS;
  const cooldownMs = options.cooldownMs ?? OTP_SEND_COOLDOWN_MS;
  const hourlyWindowMs = options.hourlyWindowMs ?? OTP_HOURLY_WINDOW_MS;
  const maxSendsPerHour = options.maxSendsPerHour ?? OTP_MAX_SENDS_PER_HOUR;
  const maxEntries = options.maxEntries ?? OTP_MAX_STORE_ENTRIES;

  const codes = new Map<string, VerificationRecord>();
  const sendHistory = new Map<string, number[]>();

  const pruneExpired = (now: number): void => {
    for (const [key, record] of codes) {
      if (now > record.expiresAt) {
        codes.delete(key);
      }
    }

    const windowStart = now - hourlyWindowMs;
    for (const [key, timestamps] of sendHistory) {
      const recent = timestamps.filter((ts) => ts > windowStart);
      if (recent.length === 0) {
        sendHistory.delete(key);
      } else if (recent.length !== timestamps.length) {
        sendHistory.set(key, recent);
      }
    }
  };

  const checkAndRecordSend = (email: string, purpose: VerificationPurpose, now = Date.now()): SendLimitResult => {
    pruneExpired(now);
    const key = getVerificationKey(email, purpose);
    const windowStart = now - hourlyWindowMs;
    const recent = (sendHistory.get(key) ?? []).filter((ts) => ts > windowStart);

    const lastSentAt = recent[recent.length - 1];
    if (lastSentAt !== undefined && now - lastSentAt < cooldownMs) {
      const retryAfter = Math.ceil((cooldownMs - (now - lastSentAt)) / 1000);
      return {
        ok: false,
        retryAfter,
        error: `Please wait ${retryAfter} seconds before requesting another verification code.`,
      };
    }

    if (recent.length >= maxSendsPerHour) {
      const oldestInWindow = recent[0];
      const retryAfter = Math.max(1, Math.ceil((oldestInWindow + hourlyWindowMs - now) / 1000));
      return {
        ok: false,
        retryAfter,
        error: 'Too many verification code requests. Please try again later.',
      };
    }

    if (sendHistory.has(key)) {
      // Refresh Map insertion order so cap eviction acts as true LRU
      sendHistory.delete(key);
    } else {
      evictOldestIfOverCap(sendHistory, maxEntries);
    }
    recent.push(now);
    sendHistory.set(key, recent);
    return { ok: true, key };
  };

  const issueCode = (email: string, purpose: VerificationPurpose, code: string, now = Date.now()): string => {
    const key = getVerificationKey(email, purpose);
    if (codes.has(key)) {
      codes.delete(key);
    } else if (codes.size >= maxEntries) {
      pruneExpired(now);
      evictOldestIfOverCap(codes, maxEntries);
    }
    codes.set(key, {
      code,
      expiresAt: now + ttlMs,
      attempts: 0,
      lastSentAt: now,
    });
    return key;
  };

  const verifyCode = (
    email: string,
    purpose: VerificationPurpose,
    submittedCode: string,
    now = Date.now(),
  ): VerificationCheckResult => {
    const key = getVerificationKey(email, purpose);
    const record = codes.get(key);
    if (!record) {
      return {
        ok: false,
        error: 'Please request a verification code first.',
        code: AuthErrorCode.VERIFICATION_REQUIRED,
      };
    }

    if (now > record.expiresAt) {
      codes.delete(key);
      return {
        ok: false,
        error: 'Verification code has expired. Please request a new code.',
        code: AuthErrorCode.VERIFICATION_EXPIRED,
      };
    }

    if (!safeCompareCode(submittedCode, record.code)) {
      record.attempts += 1;
      if (record.attempts >= maxAttempts) {
        codes.delete(key);
        return {
          ok: false,
          error:
            'Too many incorrect code attempts. For your security, this code has been invalidated. Please request a new code.',
          code: AuthErrorCode.VERIFICATION_LOCKED,
        };
      }
      const remaining = maxAttempts - record.attempts;
      return {
        ok: false,
        error: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        code: AuthErrorCode.VERIFICATION_INVALID,
      };
    }

    return { ok: true, key };
  };

  const consume = (key: string): void => {
    codes.delete(key);
  };

  const clearEmail = (email: string): void => {
    for (const purpose of Object.values(VerificationPurpose)) {
      const key = getVerificationKey(email, purpose);
      codes.delete(key);
      sendHistory.delete(key);
    }
  };

  const getStats = () => ({
    codeCount: codes.size,
    sendHistoryCount: sendHistory.size,
  });

  return {
    checkAndRecordSend,
    issueCode,
    verifyCode,
    consume,
    clearEmail,
    getStats,
  };
}

export const verificationCodeStore = createVerificationCodeStore();
