import { Router, Request, Response } from 'express';
import { randomInt } from 'crypto';
import { db, saveDb, getNextUserId } from '../db';
import {
  hashPassword,
  verifyPassword,
  createSession,
  invalidateSession,
  getAuthenticatedUser,
} from '../auth';
import { generateUniqueAnonymousAlias, checkNameConflict } from '../utils/aliases';
import { getResendClient } from '../services/resend';
import { User, NotificationPreferences, NotificationPermissionStateEnum, NotificationTimeEnum, NotificationFrequencyEnum } from '../../src/types';
import { updateNotificationsSchema } from '../../src/schemas/validation';
import { evaluatePassword } from '../../src/utils/passwordPolicy';

export const authRouter = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Instant Guest Auth (Zero-friction anonymous start with numeric ID)
authRouter.post('/guest', (_req: Request, res: Response) => {
  const { alias, avatarColor } = generateUniqueAnonymousAlias(db.users);
  const nextId = getNextUserId();

  const guestUser: User = {
    id: nextId,
    email: `guest-${Math.random().toString(36).substring(2, 8)}@tonight.anonymous`,
    isGuest: true,
    anonymousAlias: alias,
    useAlias: true,
    avatarColor,
    createdAt: new Date(),
    notificationsEnabled: false,
  };

  db.users.push(guestUser);
  const token = createSession(guestUser.id);

  res.json({ user: guestUser, token });
});

// Send 6-digit Email Verification Code
authRouter.post('/send-verification', async (req: Request, res: Response) => {
  const { email, purpose } = req.body;
  const cleanEmail = (email || '').trim().toLowerCase();

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address (e.g. user@example.com)' });
  }

  if (purpose === 'register') {
    const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists. Please sign in instead.' });
    }
  }

  const now = Date.now();
  db.verificationCodes = db.verificationCodes || {};
  const existingCode = db.verificationCodes[cleanEmail];

  if (existingCode && now - existingCode.lastSentAt < 30 * 1000) {
    const waitSeconds = Math.ceil((30 * 1000 - (now - existingCode.lastSentAt)) / 1000);
    return res.status(429).json({
      error: `Please wait ${waitSeconds} seconds before requesting another verification code.`,
      retryAfterSeconds: waitSeconds,
    });
  }

  const code = randomInt(100000, 999999).toString();
  const expiresAt = now + 10 * 60 * 1000; // 10 minutes

  db.verificationCodes[cleanEmail] = {
    code,
    expiresAt,
    attempts: 0,
    lastSentAt: now,
  };
  saveDb();

  const resend = getResendClient();
  let deliveredViaResend = false;

  if (resend) {
    try {
      const emailResult = await resend.emails.send({
        from: 'Tonight App <onboarding@resend.dev>',
        to: cleanEmail,
        subject: `${code} is your Tonight verification code`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #09090b; color: #f4f4f5; border-radius: 16px; border: 1px solid #27272a;">
            <div style="text-align: center; margin-bottom: 24px;">
              <span style="font-size: 28px;">🌙</span>
              <h1 style="font-size: 20px; font-weight: 700; color: #ffffff; margin: 8px 0 0 0;">Tonight Verification</h1>
              <p style="font-size: 13px; color: #a1a1aa; margin-top: 4px;">Enter this code to verify your account</p>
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

  console.log(`[AUTH] Verification code for ${cleanEmail}: ${code} (Delivered via Resend: ${deliveredViaResend})`);

  res.json({
    success: true,
    message: deliveredViaResend
      ? 'Verification code sent to your inbox!'
      : 'Verification code sent (check server logs in preview mode)',
    deliveredViaResend,
    expiresInSeconds: 600,
  });
});

// Verify Email Code Directly
authRouter.post('/verify-email', (req: Request, res: Response) => {
  const { email, code } = req.body;
  const cleanEmail = (email || '').trim().toLowerCase();
  const inputCode = String(code || '').trim();

  if (!cleanEmail || !inputCode) {
    return res.status(400).json({ error: 'Email and verification code are required' });
  }

  const record = db.verificationCodes ? db.verificationCodes[cleanEmail] : undefined;
  if (!record) {
    return res.status(400).json({
      error: 'No verification request found for this email. Please request a new code.',
      code: 'VERIFICATION_NOT_FOUND',
    });
  }

  if (Date.now() > record.expiresAt) {
    delete db.verificationCodes[cleanEmail];
    saveDb();
    return res.status(400).json({
      error: 'Verification code has expired. Please request a new code.',
      code: 'VERIFICATION_EXPIRED',
    });
  }

  if (record.code !== inputCode) {
    record.attempts = (record.attempts || 0) + 1;
    saveDb();
    if (record.attempts >= 5) {
      delete db.verificationCodes[cleanEmail];
      saveDb();
      return res.status(400).json({
        error: 'Too many incorrect code attempts. For your security, this code has been invalidated. Please request a new code.',
        code: 'VERIFICATION_LOCKED',
      });
    }
    const remaining = 5 - record.attempts;
    return res.status(400).json({
      error: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      code: 'VERIFICATION_INVALID',
    });
  }

  const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (user) {
    user.isEmailVerified = true;
  }
  delete db.verificationCodes[cleanEmail];
  saveDb();

  res.json({ success: true, message: 'Email verified successfully!', user });
});

// Register with Email (Requires Email Verification, Secured with Bcrypt & Cryptographic Sessions)
authRouter.post('/register', async (req: Request, res: Response) => {
  const { email, password, verificationCode, displayName, alias, useAlias } = req.body;
  const cleanEmail = (email || '').trim().toLowerCase();

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }

  if (!password || !password.trim()) {
    return res.status(400).json({ error: 'Password is required' });
  }

  const passwordEval = evaluatePassword(password);
  if (!passwordEval.isValid) {
    return res.status(400).json({
      error: passwordEval.errorMessage || 'Password does not meet modern security requirements',
    });
  }

  const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (existing) {
    return res.status(400).json({ error: 'An account with this email already exists. Please sign in.' });
  }

  // Validate verification code
  const record = db.verificationCodes ? db.verificationCodes[cleanEmail] : undefined;
  if (!record) {
    return res.status(400).json({
      error: 'Please request a verification code first.',
      code: 'VERIFICATION_REQUIRED',
    });
  }

  if (Date.now() > record.expiresAt) {
    delete db.verificationCodes[cleanEmail];
    saveDb();
    return res.status(400).json({
      error: 'Verification code has expired. Please request a new code.',
      code: 'VERIFICATION_EXPIRED',
    });
  }

  const inputCode = String(verificationCode || '').trim();
  if (inputCode !== record.code) {
    record.attempts = (record.attempts || 0) + 1;
    saveDb();
    if (record.attempts >= 5) {
      delete db.verificationCodes[cleanEmail];
      saveDb();
      return res.status(400).json({
        error: 'Too many incorrect code attempts. For your security, this code has been invalidated. Please request a new code.',
        code: 'VERIFICATION_LOCKED',
      });
    }
    const remaining = 5 - record.attempts;
    return res.status(400).json({
      error: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      code: 'VERIFICATION_INVALID',
    });
  }

  // Validate Display Name if provided
  let cleanDisplayName = (displayName || '').trim();
  if (cleanDisplayName) {
    if (cleanDisplayName.length < 2 || cleanDisplayName.length > 30) {
      return res.status(400).json({ error: 'Display name must be between 2 and 30 characters' });
    }
    const dispConflict = checkNameConflict(cleanDisplayName, 'displayName', db.users);
    if (dispConflict.conflict) {
      return res.status(400).json({ error: dispConflict.message });
    }
  } else {
    const prefix = cleanEmail.split('@')[0];
    const candidate = prefix.charAt(0).toUpperCase() + prefix.slice(1);
    if (!checkNameConflict(candidate, 'displayName', db.users).conflict) {
      cleanDisplayName = candidate;
    }
  }

  // Validate Alias if provided, otherwise generate guaranteed unique alias
  let chosenAlias = (alias || '').trim();
  const fallback = generateUniqueAnonymousAlias(db.users);
  if (chosenAlias) {
    const aliasConflict = checkNameConflict(chosenAlias, 'alias', db.users);
    if (aliasConflict.conflict) {
      return res.status(400).json({ error: aliasConflict.message });
    }
  } else {
    chosenAlias = fallback.alias;
  }

  const nextId = getNextUserId();

  const newUser: User = {
    id: nextId,
    email: cleanEmail,
    displayName: cleanDisplayName || undefined,
    anonymousAlias: chosenAlias,
    useAlias: useAlias !== undefined ? Boolean(useAlias) : true,
    isGuest: false,
    isEmailVerified: true,
    avatarColor: fallback.avatarColor,
    city: 'New York',
    createdAt: new Date(),
    notificationsEnabled: false,
  };

  const hashedPassword = await hashPassword(password);

  db.users.push(newUser);
  db.passwords = db.passwords || {};
  db.passwords[String(newUser.id)] = hashedPassword;
  delete db.verificationCodes[cleanEmail];

  const token = createSession(newUser.id);

  res.json({ user: newUser, token });
});

// Login with Email strictly (Requires Password Verification, Secured with Bcrypt & Cryptographic Sessions)
authRouter.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const input = (email || '').trim().toLowerCase();
  if (!input) {
    return res.status(400).json({ error: 'Email is required' });
  }

  if (!EMAIL_REGEX.test(input)) {
    return res.status(400).json({
      error: 'Please enter a valid email address.',
    });
  }

  const user = db.users.find((u) => u.email.toLowerCase() === input);
  if (!user) {
    return res.status(404).json({
      error: 'No account found for this email address. Please create an account.',
    });
  }

  const expectedPassword = db.passwords ? db.passwords[String(user.id)] : undefined;
  if (!expectedPassword) {
    return res.status(401).json({ error: 'No password set for this account. Please reset password.' });
  }

  const isPasswordValid = await verifyPassword(password || '', expectedPassword);
  if (!isPasswordValid) {
    return res.status(401).json({ error: 'Incorrect password.' });
  }

  const token = createSession(user.id);

  res.json({ user, token });
});

// Logout & invalidate session token
authRouter.post('/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (token) {
      invalidateSession(token);
    }
  }
  res.json({ success: true, message: 'Logged out successfully' });
});

// List Test Accounts (For developer testing and quick-switching)
authRouter.get('/test-users', (_req: Request, res: Response) => {
  const testUsers = db.users.filter((u) => u.email.startsWith('test-user-'));
  const testUsersList = testUsers.map((u) => {
    const plans = db.activities.filter((a) => a.userId === u.id);
    return {
      id: u.id,
      email: u.email,
      password: 'password1',
      displayName: u.displayName,
      alias: u.anonymousAlias,
      useAlias: u.useAlias,
      avatarColor: u.avatarColor,
      city: u.city || 'New York',
      plansCount: plans.length,
      plans: plans.map((p) => ({ id: p.id, title: p.title, timeSlot: p.timeSlot, usedAlias: p.usedAlias })),
    };
  });
  res.json({ testUsers: testUsersList });
});

// Get Current Authenticated User
authRouter.get('/me', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json({ user });
});

// Update User Profile
authRouter.put('/profile', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const { displayName, anonymousAlias, useAlias, avatarColor, city } = req.body;

  if (displayName !== undefined) {
    const cleanDisplay = String(displayName).trim();
    if (cleanDisplay.length > 0) {
      if (cleanDisplay.length < 2 || cleanDisplay.length > 30) {
        return res.status(400).json({ error: 'Display name must be between 2 and 30 characters.' });
      }
      const conflict = checkNameConflict(cleanDisplay, 'displayName', db.users, user.id);
      if (conflict.conflict) {
        return res.status(400).json({ error: conflict.message });
      }
      user.displayName = cleanDisplay;

      for (const act of db.activities) {
        if (act.userId === user.id && act.usedAlias === false) {
          if (!act.anonymousAuthor) {
            act.anonymousAuthor = { alias: cleanDisplay, avatarColor: user.avatarColor, badgeIcon: 'Sparkles' };
          } else {
            act.anonymousAuthor.alias = cleanDisplay;
          }
        }
      }
    } else {
      delete user.displayName;
    }
  }

  if (anonymousAlias !== undefined) {
    const cleanAlias = String(anonymousAlias).trim();
    if (cleanAlias.length < 2 || cleanAlias.length > 30) {
      return res.status(400).json({ error: 'Alias must be between 2 and 30 characters.' });
    }
    const conflict = checkNameConflict(cleanAlias, 'alias', db.users, user.id);
    if (conflict.conflict) {
      return res.status(400).json({ error: conflict.message });
    }
    user.anonymousAlias = cleanAlias;
  }

  if (useAlias !== undefined) {
    user.useAlias = Boolean(useAlias);
  }

  if (avatarColor) {
    user.avatarColor = avatarColor;
  }

  if (city) {
    user.city = String(city).trim();
  }

  saveDb();
  res.json({ user, message: 'Profile updated successfully' });
});

// Regenerate Anonymous Persona
authRouter.post('/regenerate-alias', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const { alias, avatarColor } = generateUniqueAnonymousAlias(db.users, user.id);
  user.anonymousAlias = alias;
  if (!user.avatarColor) {user.avatarColor = avatarColor;}
  saveDb();

  res.json({ user, alias, message: 'Generated new unique alias' });
});

// Update Notification Preferences
authRouter.put('/notifications', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  if (user.isGuest) {
    return res.status(403).json({ error: 'Guests cannot enable push notifications. Please sign in or register to save notification preferences.' });
  }

  const payload = (req.body && typeof req.body.notificationSettings === 'object' && req.body.notificationSettings !== null)
    ? req.body.notificationSettings
    : req.body;

  const validation = updateNotificationsSchema.safeParse(payload);
  if (!validation.success) {
    const firstError = validation.error.issues[0]?.message || 'Invalid notification settings';
    return res.status(400).json({ error: firstError, details: validation.error.issues });
  }

  const { enabled, time, frequency, browserPermission, timezone, pushSubscription } = validation.data;

  if (enabled === false) {
    user.notificationsEnabled = false;
    delete user.notificationSettings;
    saveDb();
    return res.json({ success: true, user, notificationsEnabled: false });
  }

  const isTimeChanged = Boolean(user.notificationSettings && time && time !== user.notificationSettings.time);
  const isToggledOn = !user.notificationsEnabled;
  const shouldResetHistory = isTimeChanged || isToggledOn;

  const newPreferences: NotificationPreferences = {
    time: time || user.notificationSettings?.time || NotificationTimeEnum.KICKOFF_1800,
    frequency: (frequency as NotificationPreferences['frequency']) || user.notificationSettings?.frequency || NotificationFrequencyEnum.DAILY,
    browserPermission: (browserPermission as NotificationPreferences['browserPermission']) || user.notificationSettings?.browserPermission || NotificationPermissionStateEnum.DEFAULT,
    timezone: timezone || 'UTC',
    pushSubscription: pushSubscription !== undefined ? pushSubscription : user.notificationSettings?.pushSubscription,
    lastNotifiedDate: shouldResetHistory ? undefined : user.notificationSettings?.lastNotifiedDate,
    lastNotifiedSlot: shouldResetHistory ? undefined : user.notificationSettings?.lastNotifiedSlot,
  };

  user.notificationsEnabled = true;
  user.notificationSettings = newPreferences;
  saveDb();

  res.json({
    success: true,
    user,
    notificationsEnabled: true,
    notificationSettings: user.notificationSettings,
  });
});
