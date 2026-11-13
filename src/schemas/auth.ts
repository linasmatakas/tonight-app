import { z } from 'zod';
import {
  AuthUserResponse,
  LoginResponse,
  LogoutResponse,
  NotificationFrequency,
  NotificationPermissionState,
  NotificationPreferences,
  RegenerateAliasResponse,
  SendVerificationCodeResponse,
  TimeSlot,
  UpdateNotificationsPayload,
  UpdateNotificationsResponse,
  UpdateProfileResponse,
  User,
  VerificationPurpose,
  VerifyEmailCodeResponse,
} from '#shared/types';
import { avatarColorSchema, pushSubscriptionSchema } from './common';
import { ContractAuthLevel, ContractDomain, createContractGroup } from './contractDsl';

export const passwordSchema = z
  .string()
  .min(8, { message: 'Password must be at least 8 characters long' })
  .max(128, { message: 'Password cannot exceed 128 characters' })
  .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
  .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
  .regex(/[0-9]/, { message: 'Password must contain at least one number' })
  .regex(/[^A-Za-z0-9]/, { message: 'Password must contain at least one special character (!@#$%^&*)' });

export const loginUserSchema = z.object({
  email: z.string().trim().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

export const registerUserSchema = z.object({
  email: z.string().trim().email({ message: 'Please enter a valid email address' }),
  password: passwordSchema,
  verificationCode: z.string().trim().length(6, { message: 'Verification code must be 6 digits' }),
  displayName: z.string().trim().min(2).max(30).optional(),
  alias: z.string().trim().min(2).max(30).optional(),
  useAlias: z.boolean().default(true),
});

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .max(30, { message: 'Display name cannot exceed 30 characters' })
    .optional()
    .or(z.literal('')),
  anonymousAlias: z
    .string()
    .trim()
    .min(2, { message: 'Alias must be at least 2 characters' })
    .max(30, { message: 'Alias cannot exceed 30 characters' }),
  useAlias: z.boolean().default(true),
  avatarColor: z.string().optional(),
  city: z.string().max(80).optional(),
});

export const updateProfileRequestSchema = z.object({
  displayName: z.string().max(30).optional(),
  anonymousAlias: z.string().min(2).max(30).optional(),
  useAlias: z.boolean().optional(),
  avatarColor: avatarColorSchema.optional(),
  city: z.string().max(80).optional(),
});

export const sendVerificationCodeRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .email({ message: 'Please enter a valid email address (e.g. user@example.com)' }),
  purpose: z.nativeEnum(VerificationPurpose).optional(),
});

export const verifyEmailCodeRequestSchema = z.object({
  email: z.string().trim().min(1, { message: 'Email and verification code are required' }),
  code: z.union([z.string().trim().min(1), z.number()]),
});

const baseUpdateNotificationsSchema = z.object({
  enabled: z.boolean().optional(),
  time: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'Time must be in HH:MM format (24h)' })
    .optional(),
  frequency: z.nativeEnum(NotificationFrequency).optional(),
  browserPermission: z.nativeEnum(NotificationPermissionState).optional(),
  timezone: z.string().max(80).optional(),
  pushSubscription: pushSubscriptionSchema.optional(),
});

export const updateNotificationsRequestSchema: z.ZodType<UpdateNotificationsPayload> = z.preprocess(
  (val) => {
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
  },
  baseUpdateNotificationsSchema
);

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
  city: z.string().optional(),
  createdAt: z.coerce.date(),
  notificationsEnabled: z.boolean(),
  notificationSettings: notificationPreferencesSchema.optional(),
}) satisfies z.ZodType<User>;

export const getCurrentUserResponseSchema = z.object({
  user: userSchema,
}) satisfies z.ZodType<AuthUserResponse>;

export const loginResponseSchema = z.object({
  user: userSchema,
  token: z.string(),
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

export const verifyEmailCodeResponseSchema = z.object({
  user: userSchema.optional(),
}) satisfies z.ZodType<VerifyEmailCodeResponse>;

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

export const logoutResponseSchema = z.object({}) satisfies z.ZodType<LogoutResponse>;

export const testUserSummarySchema = z.object({
  id: z.number(),
  email: z.string(),
  password: z.string(),
  displayName: z.string().optional(),
  alias: z.string(),
  useAlias: z.boolean(),
  avatarColor: avatarColorSchema,
  city: z.string(),
  plansCount: z.number(),
  plans: z.array(
    z.object({
      id: z.number(),
      title: z.string(),
      timeSlot: z.nativeEnum(TimeSlot).optional(),
      usedAlias: z.boolean().optional(),
    })
  ),
});

export const getTestUsersResponseSchema = z.object({
  testUsers: z.array(testUserSummarySchema),
});

export const authContracts = createContractGroup(ContractDomain.AUTH, '/api/auth', (r) => ({
  sendVerificationCode: r.post('/send-verification', 'Send 6-digit email verification code via Resend', {
    body: sendVerificationCodeRequestSchema,
    response: sendVerificationCodeResponseSchema,
    errorStatusCodes: [429],
  }),
  verifyEmailCode: r.post('/verify-email', 'Verify 6-digit email verification code', {
    body: verifyEmailCodeRequestSchema,
    response: verifyEmailCodeResponseSchema,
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
  logout: r.post('/logout', 'Logout and invalidate bearer session token', {
    response: logoutResponseSchema,
  }),
  getTestUsers: r.get('/test-users', 'List developer test accounts for quick switching', {
    response: getTestUsersResponseSchema,
  }),
  getCurrentUser: r.get('/me', 'Get current authenticated user profile', {
    auth: ContractAuthLevel.REQUIRED,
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
}));
