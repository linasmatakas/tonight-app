import { z } from 'zod';
import {
  AuthUserResponse,
  DeleteAccountResponse,
  LoginFlowMode,
  LoginResponse,
  LogoutResponse,
  NotificationFrequency,
  NotificationPermissionState,
  NotificationPreferences,
  RegenerateAliasResponse,
  SendVerificationCodeResponse,
  UpdateNotificationsPayload,
  UpdateNotificationsResponse,
  UpdateProfileResponse,
  User,
  VerificationPurpose,
} from '#shared/types';
import {
  avatarColorSchema,
  optionalTrimmedString,
  pushSubscriptionSchema,
  trimmedEmail,
  trimmedString,
  userLocationSchema,
} from './common';
import { ContractAuthLevel, ContractDomain, createContractGroup } from './contractDsl';

export const passwordSchema = z
  .string()
  .min(8, { message: 'Password must be at least 8 characters long' })
  .max(128, { message: 'Password cannot exceed 128 characters' })
  .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
  .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
  .regex(/[0-9]/, { message: 'Password must contain at least one number' })
  .regex(/[^A-Za-z0-9]/, {
    message: 'Password must contain at least one special character (!@#$%^&*)',
  });

export const loginUserSchema = z.object({
  email: trimmedEmail('Please enter a valid email address'),
  password: z.string().min(1, { message: 'Password is required' }),
});

export const loginWithCodeSchema = z.object({
  email: trimmedEmail('Please enter a valid email address'),
  verificationCode: trimmedString().length(6, { message: 'Verification code must be 6 digits' }),
});

export const resetPasswordSchema = z.object({
  email: trimmedEmail('Please enter a valid email address'),
  verificationCode: trimmedString().length(6, { message: 'Verification code must be 6 digits' }),
  newPassword: passwordSchema,
});

export const loginFormSchema = z
  .object({
    mode: z.nativeEnum(LoginFlowMode),
    email: trimmedEmail('Please enter a valid email address'),
    password: z.string(),
    verificationCode: trimmedString().max(6, { message: 'Verification code must be 6 digits' }),
  })
  .superRefine((data, ctx) => {
    if (data.mode === LoginFlowMode.PASSWORD) {
      if (data.password.length === 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['password'], message: 'Password is required' });
      }
      return;
    }

    if (data.verificationCode.length !== 6) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['verificationCode'],
        message: 'Verification code must be 6 digits',
      });
    }
  });

export const registerUserSchema = z.object({
  email: trimmedEmail('Please enter a valid email address'),
  password: passwordSchema,
  verificationCode: trimmedString().length(6, { message: 'Verification code must be 6 digits' }),
  displayName: optionalTrimmedString(
    trimmedString()
      .min(2, { message: 'Display name must be between 2 and 30 characters' })
      .max(30, { message: 'Display name must be between 2 and 30 characters' }),
  ),
  alias: optionalTrimmedString(trimmedString().min(2).max(30)),
  useAlias: z.boolean().default(true),
  cityToken: trimmedString().min(1, { message: 'Please select a verified home city' }).max(1024),
});

export const registerFormSchema = z.object({
  email: trimmedEmail('Please enter a valid email address'),
  password: passwordSchema,
  verificationCode: trimmedString().length(6, { message: 'Verification code must be 6 digits' }),
  city: trimmedString().min(1, { message: 'Please select your home city' }).max(120),
  displayName: optionalTrimmedString(trimmedString().min(2).max(30)),
  alias: optionalTrimmedString(trimmedString().min(2).max(30)),
  useAlias: z.boolean().default(true),
});

export const updateProfileSchema = z.object({
  displayName: trimmedString()
    .max(30, { message: 'Display name cannot exceed 30 characters' })
    .refine((val) => val.length === 0 || val.length >= 2, {
      message: 'Display name must be at least 2 characters',
    }),
  anonymousAlias: trimmedString()
    .min(2, { message: 'Alias must be at least 2 characters' })
    .max(30, { message: 'Alias cannot exceed 30 characters' }),
  useAlias: z.boolean().default(true),
  avatarColor: z.string().optional(),
});

export const updateProfileRequestSchema = z.object({
  displayName: trimmedString()
    .max(30, { message: 'Display name must be between 2 and 30 characters.' })
    .refine((val) => val.length === 0 || val.length >= 2, {
      message: 'Display name must be between 2 and 30 characters.',
    })
    .optional(),
  anonymousAlias: trimmedString()
    .min(2, { message: 'Alias must be between 2 and 30 characters.' })
    .max(30, { message: 'Alias must be between 2 and 30 characters.' })
    .optional(),
  useAlias: z.boolean().optional(),
  avatarColor: avatarColorSchema.optional(),
  cityToken: trimmedString().min(1).max(1024).optional(),
});

export const sendVerificationCodeRequestSchema = z.object({
  email: trimmedEmail('Please enter a valid email address (e.g. user@example.com)'),
  purpose: z.nativeEnum(VerificationPurpose).optional(),
});

const baseUpdateNotificationsSchema = z.object({
  enabled: z.boolean().optional(),
  time: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'Time must be in HH:MM format (24h)' })
    .optional(),
  frequency: z.nativeEnum(NotificationFrequency).optional(),
  browserPermission: z.nativeEnum(NotificationPermissionState).optional(),
  timezone: optionalTrimmedString(trimmedString().max(80)),
  pushSubscription: pushSubscriptionSchema.optional(),
});

export const updateNotificationsRequestSchema: z.ZodType<UpdateNotificationsPayload> = z.preprocess((val) => {
  if (
    val &&
    typeof val === 'object' &&
    'notificationSettings' in val &&
    typeof (val as Record<string, unknown>).notificationSettings === 'object' &&
    (val as Record<string, unknown>).notificationSettings !== undefined
  ) {
    return (val as Record<string, unknown>).notificationSettings;
  }
  return val;
}, baseUpdateNotificationsSchema);

export const notificationPreferencesSchema = z.object({
  time: z.string(),
  frequency: z.nativeEnum(NotificationFrequency),
  browserPermission: z.nativeEnum(NotificationPermissionState),
  timezone: z.string(),
  lastNotifiedDate: z.string().optional(),
  lastNotifiedSlot: z.string().optional(),
  pushSubscription: pushSubscriptionSchema.optional(),
}) satisfies z.ZodType<NotificationPreferences>;

export const userSchema = z.object({
  id: z.number(),
  email: z.string(),
  displayName: z.string().optional(),
  anonymousAlias: z.string(),
  useAlias: z.boolean(),
  isGuest: z.boolean(),
  isEmailVerified: z.boolean().optional(),
  avatarColor: avatarColorSchema,
  location: userLocationSchema,
  createdAt: z.coerce.date(),
  notificationsEnabled: z.boolean(),
  notificationSettings: notificationPreferencesSchema.optional(),
}) satisfies z.ZodType<User>;

export const getCurrentUserResponseSchema = z.object({
  user: userSchema.optional(),
}) satisfies z.ZodType<AuthUserResponse>;

export const loginResponseSchema = z.object({
  user: userSchema,
}) satisfies z.ZodType<LoginResponse>;

export const sendVerificationCodeResponseSchema = z.object({
  code: z.string().optional(),
  emailSent: z.boolean().optional(),
  deliveryWarning: z.string().optional(),
  error: z.string().optional(),
  retryAfter: z.number().optional(),
  deliveredViaResend: z.boolean().optional(),
  expiresInSeconds: z.number().optional(),
}) satisfies z.ZodType<SendVerificationCodeResponse>;

export const updateProfileResponseSchema = z.object({
  user: userSchema,
}) satisfies z.ZodType<UpdateProfileResponse>;

export const updateNotificationsResponseSchema = z.object({
  user: userSchema,
  notificationsEnabled: z.boolean(),
  notificationSettings: notificationPreferencesSchema.optional(),
}) satisfies z.ZodType<UpdateNotificationsResponse>;

export const regenerateAliasResponseSchema = z.object({
  alias: z.string(),
  user: userSchema.optional(),
}) satisfies z.ZodType<RegenerateAliasResponse>;

export const deleteAccountRequestSchema = z.object({
  confirmEmail: trimmedEmail('Please enter your account email address to confirm'),
});

export const logoutResponseSchema = z.object({}) satisfies z.ZodType<LogoutResponse>;
export const deleteAccountResponseSchema = z.object({}) satisfies z.ZodType<DeleteAccountResponse>;

export const authContracts = createContractGroup(ContractDomain.AUTH, '/api/auth', (r) => ({
  sendVerificationCode: r.post('/send-verification', 'Send 6-digit email verification code via Resend', {
    body: sendVerificationCodeRequestSchema,
    response: sendVerificationCodeResponseSchema,
    errorStatusCodes: [429],
  }),
  registerWithEmail: r.post('/register', 'Register account with verified email, password, and persona', {
    body: registerUserSchema,
    response: loginResponseSchema,
  }),
  loginWithEmail: r.post('/login', 'Authenticate with email and password', {
    body: loginUserSchema,
    response: loginResponseSchema,
    errorStatusCodes: [401, 404],
  }),
  loginWithCode: r.post('/login-code', 'Authenticate with email and 6-digit verification code', {
    body: loginWithCodeSchema,
    response: loginResponseSchema,
    errorStatusCodes: [400],
  }),
  resetPassword: r.post('/reset-password', 'Reset password with 6-digit verification code and create a fresh session', {
    body: resetPasswordSchema,
    response: loginResponseSchema,
    errorStatusCodes: [400],
  }),
  logout: r.post('/logout', 'Logout and invalidate HttpOnly session cookie', {
    response: logoutResponseSchema,
  }),
  getCurrentUser: r.get('/me', 'Get current authenticated user profile if signed in', {
    auth: ContractAuthLevel.OPTIONAL,
    response: getCurrentUserResponseSchema,
  }),
  updateProfile: r.put('/profile', 'Update user display name, anonymous alias, avatar color, or city', {
    auth: ContractAuthLevel.REQUIRED,
    body: updateProfileRequestSchema,
    response: updateProfileResponseSchema,
  }),
  regenerateAlias: r.post('/regenerate-alias', 'Regenerate unique anonymous night owl persona', {
    auth: ContractAuthLevel.REQUIRED,
    response: regenerateAliasResponseSchema,
  }),
  updateNotifications: r.put('/notifications', 'Update user evening reminder & web push notification preferences', {
    auth: ContractAuthLevel.REQUIRED,
    body: updateNotificationsRequestSchema,
    response: updateNotificationsResponseSchema,
  }),
  deleteAccount: r.post('/delete-account', 'Delete account by scrubbing PII and anonymizing as a ghost user', {
    auth: ContractAuthLevel.REQUIRED,
    body: deleteAccountRequestSchema,
    response: deleteAccountResponseSchema,
    errorStatusCodes: [400],
  }),
}));
