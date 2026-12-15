import { describe, expect, it } from 'vitest';
import { AuthErrorCode, VerificationPurpose } from '#shared/types';
import {
  createVerificationCodeStore,
  OTP_HOURLY_WINDOW_MS,
  OTP_SEND_COOLDOWN_MS,
  OTP_TTL_MS,
} from './verificationCodeStore';

describe('createVerificationCodeStore', () => {
  it('locks and invalidates a code after 3 incorrect attempts', () => {
    const store = createVerificationCodeStore();
    const t0 = 1_700_000_000_000;
    store.issueCode('Owl@Example.com', VerificationPurpose.LOGIN_CODE, '123456', t0);

    const first = store.verifyCode('owl@example.com', VerificationPurpose.LOGIN_CODE, '000000', t0 + 1000);
    expect(first).toEqual({
      ok: false,
      code: AuthErrorCode.VERIFICATION_INVALID,
      error: 'Incorrect verification code. 2 attempts remaining.',
    });

    const second = store.verifyCode('owl@example.com', VerificationPurpose.LOGIN_CODE, '1234', t0 + 2000);
    expect(second).toEqual({
      ok: false,
      code: AuthErrorCode.VERIFICATION_INVALID,
      error: 'Incorrect verification code. 1 attempt remaining.',
    });

    const third = store.verifyCode('owl@example.com', VerificationPurpose.LOGIN_CODE, '999999', t0 + 3000);
    expect(third.ok).toBe(false);
    if (!third.ok) {
      expect(third.code).toBe(AuthErrorCode.VERIFICATION_LOCKED);
    }

    // Even the previously valid code is now invalidated
    const afterLock = store.verifyCode('owl@example.com', VerificationPurpose.LOGIN_CODE, '123456', t0 + 4000);
    expect(afterLock.ok).toBe(false);
    if (!afterLock.ok) {
      expect(afterLock.code).toBe(AuthErrorCode.VERIFICATION_REQUIRED);
    }
  });

  it('verifies matching codes, expires stale codes, and overwrites previous codes on re-issue', () => {
    const store = createVerificationCodeStore();
    const t0 = 1_700_000_000_000;

    store.issueCode('owl@example.com', VerificationPurpose.REGISTER, '111111', t0);
    store.issueCode('owl@example.com', VerificationPurpose.REGISTER, '222222', t0 + 5000);

    const oldResult = store.verifyCode('owl@example.com', VerificationPurpose.REGISTER, '111111', t0 + 6000);
    expect(oldResult.ok).toBe(false);

    const validResult = store.verifyCode('owl@example.com', VerificationPurpose.REGISTER, '222222', t0 + 6000);
    expect(validResult.ok).toBe(true);

    const expiredResult = store.verifyCode(
      'owl@example.com',
      VerificationPurpose.REGISTER,
      '222222',
      t0 + 5000 + OTP_TTL_MS + 1,
    );
    expect(expiredResult.ok).toBe(false);
    if (!expiredResult.ok) {
      expect(expiredResult.code).toBe(AuthErrorCode.VERIFICATION_EXPIRED);
    }
  });

  it('enforces a 60-second cooldown and 5 sends/hour per (purpose, email) sliding window', () => {
    const store = createVerificationCodeStore();
    const t0 = 1_700_000_000_000;

    expect(store.checkAndRecordSend('owl@example.com', VerificationPurpose.LOGIN_CODE, t0).ok).toBe(true);

    // Blocked within 60s cooldown
    const tooSoon = store.checkAndRecordSend('owl@example.com', VerificationPurpose.LOGIN_CODE, t0 + 20_000);
    expect(tooSoon.ok).toBe(false);
    if (!tooSoon.ok) {
      expect(tooSoon.retryAfter).toBe(40);
    }

    // Separate purpose is tracked independently
    expect(store.checkAndRecordSend('owl@example.com', VerificationPurpose.RESET_PASSWORD, t0 + 20_000).ok).toBe(true);

    // 4 more sends spaced by 60s reach the 5/hour cap
    for (let i = 1; i <= 4; i += 1) {
      const res = store.checkAndRecordSend(
        'owl@example.com',
        VerificationPurpose.LOGIN_CODE,
        t0 + i * OTP_SEND_COOLDOWN_MS,
      );
      expect(res.ok).toBe(true);
    }

    // 6th send within the same hour is rejected even after 60s cooldown
    const sixth = store.checkAndRecordSend(
      'owl@example.com',
      VerificationPurpose.LOGIN_CODE,
      t0 + 5 * OTP_SEND_COOLDOWN_MS,
    );
    expect(sixth.ok).toBe(false);
    if (!sixth.ok) {
      expect(sixth.error).toContain('Too many verification code requests');
      expect(sixth.retryAfter).toBeGreaterThan(0);
    }

    // Once the first send ages out of the 1-hour window, a new send succeeds
    const afterWindow = store.checkAndRecordSend(
      'owl@example.com',
      VerificationPurpose.LOGIN_CODE,
      t0 + OTP_HOURLY_WINDOW_MS + 1,
    );
    expect(afterWindow.ok).toBe(true);
  });

  it('prunes expired entries, caps map size against spraying, and clears all purposes for an email', () => {
    const store = createVerificationCodeStore({ maxEntries: 3 });
    const t0 = 1_700_000_000_000;

    store.checkAndRecordSend('a@example.com', VerificationPurpose.REGISTER, t0);
    store.issueCode('a@example.com', VerificationPurpose.REGISTER, '100001', t0);
    store.checkAndRecordSend('b@example.com', VerificationPurpose.REGISTER, t0 + 1000);
    store.issueCode('b@example.com', VerificationPurpose.REGISTER, '100002', t0 + 1000);
    store.checkAndRecordSend('c@example.com', VerificationPurpose.REGISTER, t0 + 2000);
    store.issueCode('c@example.com', VerificationPurpose.REGISTER, '100003', t0 + 2000);
    store.checkAndRecordSend('d@example.com', VerificationPurpose.REGISTER, t0 + 3000);
    store.issueCode('d@example.com', VerificationPurpose.REGISTER, '100004', t0 + 3000);

    expect(store.getStats()).toEqual({ codeCount: 3, sendHistoryCount: 3 });
    // Oldest entry ('a@example.com') was evicted
    expect(store.verifyCode('a@example.com', VerificationPurpose.REGISTER, '100001', t0 + 4000).ok).toBe(false);

    store.clearEmail('b@example.com');
    expect(store.getStats()).toEqual({ codeCount: 2, sendHistoryCount: 2 });

    // Pruning after hourly window removes all expired records
    store.checkAndRecordSend('fresh@example.com', VerificationPurpose.REGISTER, t0 + OTP_HOURLY_WINDOW_MS + 10_000);
    expect(store.getStats()).toEqual({ codeCount: 0, sendHistoryCount: 1 });
  });

  it('refreshes active send history entries so LRU eviction drops idle keys first', () => {
    const store = createVerificationCodeStore({ maxEntries: 2 });
    const t0 = 1_700_000_000_000;

    expect(store.checkAndRecordSend('active@example.com', VerificationPurpose.LOGIN_CODE, t0).ok).toBe(true);
    expect(store.checkAndRecordSend('idle@example.com', VerificationPurpose.LOGIN_CODE, t0 + 1000).ok).toBe(true);
    // Refresh active@example.com after 60s cooldown so idle@example.com becomes the oldest entry
    expect(
      store.checkAndRecordSend('active@example.com', VerificationPurpose.LOGIN_CODE, t0 + OTP_SEND_COOLDOWN_MS).ok,
    ).toBe(true);
    // Adding a 3rd email should evict idle@example.com, preserving active@example.com's cooldown
    expect(
      store.checkAndRecordSend('new@example.com', VerificationPurpose.LOGIN_CODE, t0 + OTP_SEND_COOLDOWN_MS + 1000).ok,
    ).toBe(true);

    const activeRetry = store.checkAndRecordSend(
      'active@example.com',
      VerificationPurpose.LOGIN_CODE,
      t0 + OTP_SEND_COOLDOWN_MS + 5000,
    );
    expect(activeRetry.ok).toBe(false);
  });
});
