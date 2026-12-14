import { Router } from 'express';
import { randomInt } from 'crypto';
import { getStore, verificationCodes } from '../db';
import {
  clearSessionCookie,
  createSession,
  extractSessionToken,
  hashPassword,
  invalidateSession,
  setSessionCookie,
  verifyPassword,
} from '../auth';
import { generateUniqueAnonymousAlias } from '../utils/aliases';
import { getResendClient } from '../services/resend';
import {
  AuthErrorCode,
  NotificationPreferences,
  NotificationPermissionState,
  NotificationTime,
  NotificationFrequency,
  VerificationPurpose,
} from '#shared/types';
import { authContracts } from '#shared/schemas/auth';
import { getUserTonightDate } from '#shared/utils/tonightCycle';
import { bindContractRoute } from '../middleware/contractMiddleware';
import { isProductionAppEnv } from '../utils/appEnv';
import { verifyCityToken } from '../utils/cityToken';

const INVALID_CITY_TOKEN_ERROR = 'Invalid or expired city selection. Please choose a city from the search list.';
const INVALID_EMAIL_CODE_ERROR = 'Invalid or expired verification code. Please check the code or request a new one.';

/** Per-(purpose, email) send cooldown timestamps so unknown emails enforce identical 429 timing. */
const verificationSendCooldowns: Record<string, number> = {};

const VERIFICATION_EMAIL_COPY: Record<VerificationPurpose, { subject: string; heading: string; subtitle: string }> = {
  [VerificationPurpose.REGISTER]: {
    subject: 'Your Tonight verification code',
    heading: 'Tonight Verification',
    subtitle: 'Enter this code to verify your account',
  },
  [VerificationPurpose.LOGIN_CODE]: {
    subject: 'Your Tonight sign-in code',
    heading: 'Sign In to Tonight',
    subtitle: 'Enter this one-time code to sign in to your account',
  },
  [VerificationPurpose.RESET_PASSWORD]: {
    subject: 'Reset your Tonight password',
    heading: 'Reset Your Tonight Password',
    subtitle: 'Enter this code to choose a new password for your account',
  },
};

function getVerificationKey(email: string, purpose: VerificationPurpose): string {
  return `${purpose}:${email.toLowerCase()}`;
}

type VerificationCheckResult = { ok: true; key: string } | { ok: false; error: string; code: AuthErrorCode };

function checkVerificationCode(
  email: string,
  purpose: VerificationPurpose,
  submittedCode: string,
): VerificationCheckResult {
  const key = getVerificationKey(email, purpose);
  const record = verificationCodes[key];
  if (!record) {
    return {
      ok: false,
      error: 'Please request a verification code first.',
      code: AuthErrorCode.VERIFICATION_REQUIRED,
    };
  }

  if (Date.now() > record.expiresAt) {
    delete verificationCodes[key];
    return {
      ok: false,
      error: 'Verification code has expired. Please request a new code.',
      code: AuthErrorCode.VERIFICATION_EXPIRED,
    };
  }

  if (submittedCode !== record.code) {
    record.attempts = (record.attempts || 0) + 1;
    if (record.attempts >= 5) {
      delete verificationCodes[key];
      return {
        ok: false,
        error:
          'Too many incorrect code attempts. For your security, this code has been invalidated. Please request a new code.',
        code: AuthErrorCode.VERIFICATION_LOCKED,
      };
    }
    const remaining = 5 - record.attempts;
    return {
      ok: false,
      error: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      code: AuthErrorCode.VERIFICATION_INVALID,
    };
  }

  return { ok: true, key };
}

export const authRouter = Router();

// Send 6-digit Email Verification Code
bindContractRoute(authRouter, authContracts.sendVerificationCode, async (_req, res, { body: { email, purpose } }) => {
  const effectivePurpose = purpose ?? VerificationPurpose.REGISTER;
  const isAccountLookupFlow =
    effectivePurpose === VerificationPurpose.LOGIN_CODE || effectivePurpose === VerificationPurpose.RESET_PASSWORD;
  const existing = await getStore().users.findByEmail(email);

  if (effectivePurpose === VerificationPurpose.REGISTER && existing) {
    return res.status(400).json({ error: 'An account with this email already exists. Please sign in instead.' });
  }

  const now = Date.now();
  const key = getVerificationKey(email, effectivePurpose);
  const lastSentAt = verificationSendCooldowns[key] ?? verificationCodes[key]?.lastSentAt;

  if (lastSentAt !== undefined && now - lastSentAt < 30 * 1000) {
    const waitSeconds = Math.ceil((30 * 1000 - (now - lastSentAt)) / 1000);
    return res.status(429).json({
      error: `Please wait ${waitSeconds} seconds before requesting another verification code.`,
      retryAfter: waitSeconds,
    });
  }

  verificationSendCooldowns[key] = now;

  if (isAccountLookupFlow && !existing) {
    // Return an indistinguishable success response to prevent account email enumeration
    return res.json({
      expiresInSeconds: 600,
    });
  }

  const code = randomInt(100000, 999999).toString();
  const expiresAt = now + 10 * 60 * 1000; // 10 minutes

  verificationCodes[key] = {
    code,
    expiresAt,
    attempts: 0,
    lastSentAt: now,
  };

  const resend = getResendClient();
  const emailCopy = VERIFICATION_EMAIL_COPY[effectivePurpose];
  let deliveredViaResend = false;

  if (resend) {
    try {
      const emailResult = await resend.emails.send({
        from: 'Tonight App <onboarding@resend.dev>',
        to: email,
        subject: emailCopy.subject,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #09090b; color: #f4f4f5; border-radius: 16px; border: 1px solid #27272a;">
            <div style="text-align: center; margin-bottom: 24px;">
              <span style="font-size: 28px;">🌙</span>
              <h1 style="font-size: 20px; font-weight: 700; color: #ffffff; margin: 8px 0 0 0;">${emailCopy.heading}</h1>
              <p style="font-size: 13px; color: #a1a1aa; margin-top: 4px;">${emailCopy.subtitle}</p>
            </div>
            <div style="background: #18181b; border: 1px solid #3f3f46; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0;">
              <span style="font-family: monospace; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #a855f7; display: block;">${code}</span>
            </div>
            <p style="font-size: 12px; color: #71717a; text-align: center; margin-top: 20px;">
              This code will expire in 10 minutes. If you did not request this, you can safely ignore this email.
            </p>
          </div>
        `,
      });

      if (emailResult.error) {
        console.warn('Resend returned an error:', emailResult.error);
      } else {
        deliveredViaResend = true;
      }
    } catch (deliveryError: unknown) {
      const message = deliveryError instanceof Error ? deliveryError.message : String(deliveryError);
      console.warn('Resend exception:', message);
    }
  }

  if (!isProductionAppEnv()) {
    console.log(
      `[AUTH] Verification code (${effectivePurpose}) for ${email}: ${code} (Delivered via Resend: ${deliveredViaResend})`,
    );
  }

  res.json(
    isAccountLookupFlow
      ? { expiresInSeconds: 600 }
      : {
          deliveredViaResend,
          expiresInSeconds: 600,
        },
  );
});

// Register with Email (Requires Email Verification, Secured with Bcrypt & Cryptographic Sessions)
bindContractRoute(
  authRouter,
  authContracts.registerWithEmail,
  async (_req, res, { body: { email, password, verificationCode, displayName, alias, useAlias, cityToken } }) => {
    const { users } = getStore();

    const existing = await users.findByEmail(email);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const verificationCheck = checkVerificationCode(email, VerificationPurpose.REGISTER, verificationCode);
    if (!verificationCheck.ok) {
      return res.status(400).json({ error: verificationCheck.error, code: verificationCheck.code });
    }

    // Validate Display Name if provided
    let resolvedDisplayName = displayName;
    if (resolvedDisplayName) {
      const dispConflict = await users.findNameConflict(resolvedDisplayName);
      if (dispConflict.conflict) {
        return res.status(400).json({ error: dispConflict.message });
      }
    } else {
      const prefix = email.split('@')[0];
      const candidate = prefix.charAt(0).toUpperCase() + prefix.slice(1);
      if (!(await users.findNameConflict(candidate)).conflict) {
        resolvedDisplayName = candidate;
      }
    }

    // Validate Alias if provided, otherwise generate guaranteed unique alias
    const fallback = await generateUniqueAnonymousAlias((candidates) => users.findTakenNames(candidates));
    let chosenAlias = alias;
    if (chosenAlias) {
      const aliasConflict = await users.findNameConflict(chosenAlias);
      if (aliasConflict.conflict) {
        return res.status(400).json({ error: aliasConflict.message });
      }
    } else {
      chosenAlias = fallback.alias;
    }

    const verifiedCity = verifyCityToken(cityToken);
    if (!verifiedCity) {
      return res.status(400).json({ error: INVALID_CITY_TOKEN_ERROR });
    }
    const canonicalCity =
      (await users.findCanonicalCity(verifiedCity.city, verifiedCity.region, verifiedCity.country)) ?? verifiedCity;

    const hashedPassword = await hashPassword(password);
    const newUser = await users.create(
      {
        email,
        displayName: resolvedDisplayName,
        anonymousAlias: chosenAlias,
        useAlias: useAlias !== undefined ? Boolean(useAlias) : true,
        isGuest: false,
        isEmailVerified: true,
        avatarColor: fallback.avatarColor,
        city: canonicalCity.city,
        cityRegion: canonicalCity.region,
        cityCountry: canonicalCity.country,
        cityLat: canonicalCity.lat,
        cityLng: canonicalCity.lng,
        createdAt: new Date(),
        notificationsEnabled: false,
      },
      hashedPassword,
    );

    delete verificationCodes[verificationCheck.key];

    const token = await createSession(newUser.id);
    setSessionCookie(res, token);

    res.json({ user: newUser, token });
  },
);

// Login with Email strictly (Requires Password Verification, Secured with Bcrypt & Cryptographic Sessions)
bindContractRoute(authRouter, authContracts.loginWithEmail, async (_req, res, { body: { email, password } }) => {
  const { users } = getStore();

  const user = await users.findByEmail(email);
  if (!user) {
    return res.status(404).json({
      error: 'No account found for this email address. Please create an account.',
    });
  }

  const expectedPassword = await users.getPasswordHash(user.id);
  if (!expectedPassword) {
    return res.status(401).json({ error: 'No password set for this account. Please reset password.' });
  }

  const isPasswordValid = await verifyPassword(password, expectedPassword);
  if (!isPasswordValid) {
    return res.status(401).json({ error: 'Incorrect password.' });
  }

  const token = await createSession(user.id);
  setSessionCookie(res, token);

  res.json({ user, token });
});

// Passwordless Login with 6-digit Email Verification Code
bindContractRoute(authRouter, authContracts.loginWithCode, async (_req, res, { body: { email, verificationCode } }) => {
  const { users } = getStore();

  const user = await users.findByEmail(email);
  const verificationCheck = user
    ? checkVerificationCode(email, VerificationPurpose.LOGIN_CODE, verificationCode)
    : undefined;
  if (!user || !verificationCheck?.ok) {
    return res.status(400).json({
      error: INVALID_EMAIL_CODE_ERROR,
      code: AuthErrorCode.VERIFICATION_INVALID,
    });
  }

  delete verificationCodes[verificationCheck.key];

  const token = await createSession(user.id);
  setSessionCookie(res, token);

  res.json({ user, token });
});

// Reset Password with 6-digit Email Verification Code (revokes all prior sessions)
bindContractRoute(
  authRouter,
  authContracts.resetPassword,
  async (_req, res, { body: { email, verificationCode, newPassword } }) => {
    const { users, sessions } = getStore();

    const user = await users.findByEmail(email);
    const verificationCheck = user
      ? checkVerificationCode(email, VerificationPurpose.RESET_PASSWORD, verificationCode)
      : undefined;
    if (!user || !verificationCheck?.ok) {
      return res.status(400).json({
        error: INVALID_EMAIL_CODE_ERROR,
        code: AuthErrorCode.VERIFICATION_INVALID,
      });
    }

    const hashedPassword = await hashPassword(newPassword);
    await users.updatePasswordHash(user.id, hashedPassword);
    await sessions.deleteByUserId(user.id);
    delete verificationCodes[verificationCheck.key];

    const token = await createSession(user.id);
    setSessionCookie(res, token);

    res.json({ user, token });
  },
);

// Logout & invalidate session token
bindContractRoute(authRouter, authContracts.logout, async (req, res) => {
  const token = extractSessionToken(req);
  if (token) {
    await invalidateSession(token);
  }
  clearSessionCookie(res);
  res.json({});
});

// Get Current Authenticated User
bindContractRoute(authRouter, authContracts.getCurrentUser, (_req, res, { user }) => {
  res.json({ user });
});

// Update User Profile
bindContractRoute(
  authRouter,
  authContracts.updateProfile,
  async (_req, res, { user, body: { displayName, anonymousAlias, useAlias, avatarColor, cityToken } }) => {
    const { users } = getStore();

    let nextDisplayName: string | undefined;
    let clearDisplayName = false;
    let syncDisplayNameOnActivities: string | undefined;

    if (displayName !== undefined) {
      if (displayName.length > 0) {
        const conflict = await users.findNameConflict(displayName, user.id);
        if (conflict.conflict) {
          return res.status(400).json({ error: conflict.message });
        }
        nextDisplayName = displayName;
        syncDisplayNameOnActivities = displayName;
      } else {
        clearDisplayName = true;
      }
    }

    let nextAlias: string | undefined;
    if (anonymousAlias !== undefined) {
      const conflict = await users.findNameConflict(anonymousAlias, user.id);
      if (conflict.conflict) {
        return res.status(400).json({ error: conflict.message });
      }
      nextAlias = anonymousAlias;
    }

    let nextCityPatch:
      | {
          city: string;
          cityRegion: string;
          cityCountry: string;
          cityLat: number;
          cityLng: number;
        }
      | undefined;

    if (cityToken !== undefined) {
      const verifiedCity = verifyCityToken(cityToken);
      if (!verifiedCity) {
        return res.status(400).json({ error: INVALID_CITY_TOKEN_ERROR });
      }
      const canonicalCity =
        (await users.findCanonicalCity(verifiedCity.city, verifiedCity.region, verifiedCity.country)) ?? verifiedCity;
      nextCityPatch = {
        city: canonicalCity.city,
        cityRegion: canonicalCity.region,
        cityCountry: canonicalCity.country,
        cityLat: canonicalCity.lat,
        cityLng: canonicalCity.lng,
      };
    }

    const updatedUser = await users.updateProfile(user.id, {
      ...(clearDisplayName ? { clearDisplayName: true } : {}),
      ...(nextDisplayName !== undefined ? { displayName: nextDisplayName } : {}),
      ...(syncDisplayNameOnActivities !== undefined ? { syncDisplayNameOnActivities } : {}),
      ...(nextAlias !== undefined ? { anonymousAlias: nextAlias } : {}),
      ...(useAlias !== undefined ? { useAlias: Boolean(useAlias) } : {}),
      ...(avatarColor ? { avatarColor } : {}),
      ...(nextCityPatch ?? {}),
    });

    res.json({ user: updatedUser ?? user });
  },
);

// Regenerate Anonymous Persona
bindContractRoute(authRouter, authContracts.regenerateAlias, async (_req, res, { user }) => {
  const { users } = getStore();
  const { alias, avatarColor } = await generateUniqueAnonymousAlias((candidates) =>
    users.findTakenNames(candidates, user.id),
  );
  const updatedUser = await users.updateProfile(user.id, {
    anonymousAlias: alias,
    ...(!user.avatarColor ? { avatarColor } : {}),
  });

  res.json({ user: updatedUser ?? user, alias });
});

// Update Notification Preferences
bindContractRoute(
  authRouter,
  authContracts.updateNotifications,
  async (_req, res, { user, body: { enabled, time, frequency, browserPermission, timezone, pushSubscription } }) => {
    const { users } = getStore();

    if (enabled === false) {
      const updatedUser = await users.updateNotifications(user.id, false, undefined);
      return res.json({ user: updatedUser ?? user, notificationsEnabled: false });
    }

    const isTimeChanged = Boolean(user.notificationSettings && time && time !== user.notificationSettings.time);
    const isToggledOn = !user.notificationsEnabled;
    const shouldResetHistory = isTimeChanged || isToggledOn;

    const newPreferences: NotificationPreferences = {
      time: time || user.notificationSettings?.time || NotificationTime.KICKOFF_1800,
      frequency:
        (frequency as NotificationPreferences['frequency']) ||
        user.notificationSettings?.frequency ||
        NotificationFrequency.DAILY,
      browserPermission:
        (browserPermission as NotificationPreferences['browserPermission']) ||
        user.notificationSettings?.browserPermission ||
        NotificationPermissionState.DEFAULT,
      timezone: timezone || 'UTC',
      pushSubscription: pushSubscription !== undefined ? pushSubscription : user.notificationSettings?.pushSubscription,
      lastNotifiedDate: shouldResetHistory ? undefined : user.notificationSettings?.lastNotifiedDate,
      lastNotifiedSlot: shouldResetHistory ? undefined : user.notificationSettings?.lastNotifiedSlot,
    };

    const updatedUser = await users.updateNotifications(user.id, true, newPreferences);

    res.json({
      user: updatedUser ?? user,
      notificationsEnabled: true,
      notificationSettings: updatedUser?.notificationSettings ?? newPreferences,
    });
  },
);

// Delete current account via anonymized ghost/tombstone record
bindContractRoute(authRouter, authContracts.deleteAccount, async (_req, res, { body: { confirmEmail }, user }) => {
  if (confirmEmail.toLowerCase() !== user.email.trim().toLowerCase()) {
    return res.status(400).json({
      error: 'Entered email does not match your account email.',
      field: 'email',
    });
  }

  const { users } = getStore();
  await users.deleteAsGhost(user.id, getUserTonightDate());

  for (const purpose of Object.values(VerificationPurpose)) {
    const key = getVerificationKey(user.email, purpose);
    delete verificationCodes[key];
    delete verificationSendCooldowns[key];
  }

  clearSessionCookie(res);
  res.json({});
});
