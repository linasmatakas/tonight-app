import { z } from 'zod';
import {
  CityCategory,
  HomeCategory,
  ActivityCategory,
  ALL_ACTIVITY_CATEGORIES,
  ScopeFilterEnum,
  PlanScope,
  ActivityVibeEnum,
  TimeSlotEnum,
  NotificationFrequencyEnum,
  NotificationPermissionStateEnum,
} from '../types';

/**
 * Type guard: safely validates whether an unknown or string value is an ActivityCategory
 */
export function isActivityCategory(val: unknown): val is ActivityCategory {
  if (typeof val !== 'string') {return false;}
  return (ALL_ACTIVITY_CATEGORIES as readonly string[]).includes(val);
}

/**
 * Coerces an unknown value to a safe ActivityCategory, falling back to a default
 */
export function toActivityCategory(
  val: unknown,
  fallback: ActivityCategory = CityCategory.DINING
): ActivityCategory {
  return isActivityCategory(val) ? val : fallback;
}

// Extract enum values for Zod enum definitions
const cityCategoryValues = Object.values(CityCategory) as [string, ...string[]];
const homeCategoryValues = Object.values(HomeCategory) as [string, ...string[]];
const allCategoryValues = [...new Set([...cityCategoryValues, ...homeCategoryValues])] as [string, ...string[]];
const scopeFilterValues = Object.values(ScopeFilterEnum) as [string, ...string[]];
const planScopeValues = Object.values(PlanScope) as [string, ...string[]];
const vibeValues = Object.values(ActivityVibeEnum) as [string, ...string[]];
const timeSlotValues = Object.values(TimeSlotEnum) as [string, ...string[]];
const frequencyValues = Object.values(NotificationFrequencyEnum) as [string, ...string[]];
const permissionValues = Object.values(NotificationPermissionStateEnum) as [string, ...string[]];

/**
 * Validation schema for creating a new tonight activity
 */
export const createActivitySchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, { message: 'Title must be at least 2 characters long' })
    .max(120, { message: 'Title cannot exceed 120 characters' }),
  description: z
    .string()
    .max(500, { message: 'Description cannot exceed 500 characters' })
    .optional()
    .or(z.literal('')),
  category: z.enum(allCategoryValues),
  scope: z.enum(planScopeValues).optional().default(PlanScope.CITY),
  vibe: z.enum(vibeValues).optional().default(ActivityVibeEnum.CHILL),
  timeSlot: z
    .string()
    .optional()
    .refine(
      (val) => !val || (timeSlotValues as string[]).includes(val) || /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]\s?(AM|PM)?$/i.test(val),
      { message: 'Invalid time slot format' }
    ),
  venueOrPlace: z.string().max(100).optional().or(z.literal('')),
  venueAddress: z.string().max(200).optional().or(z.literal('')),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  city: z.string().max(80).optional(),
  region: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  useAlias: z.boolean().optional(),
});

export type CreateActivityInput = z.infer<typeof createActivitySchema>;

/**
 * Validation schema for AI suggestions query
 */
export const generateSuggestionsSchema = z.object({
  category: z.string().optional().default('movies'),
  city: z.string().optional().default('New York'),
  vibe: z.enum(vibeValues).optional().default(ActivityVibeEnum.CHILL),
  scope: z.enum(scopeFilterValues).optional().default(ScopeFilterEnum.CITY),
});

export type GenerateSuggestionsInput = z.infer<typeof generateSuggestionsSchema>;

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  expirationTime: z.number().optional(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
});

/**
 * Validation schema for updating user notifications
 */
export const updateNotificationsSchema = z.object({
  enabled: z.boolean().optional(),
  time: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'Time must be in HH:MM format (24h)' })
    .optional(),
  frequency: z.enum(frequencyValues).optional(),
  browserPermission: z.enum(permissionValues).optional(),
  timezone: z.string().max(80).optional(),
  pushSubscription: pushSubscriptionSchema.optional(),
});

export type UpdateNotificationsInput = z.infer<typeof updateNotificationsSchema>;

/**
 * Validation schema for profile updates
 */
export const updateProfileSchema = z.object({
  displayName: z.string().max(30, { message: 'Display name cannot exceed 30 characters' }).optional(),
  anonymousAlias: z.string().min(2).max(30, { message: 'Alias must be between 2 and 30 characters' }).optional(),
  useAlias: z.boolean().optional(),
  avatarColor: z.string().optional(),
  city: z.string().max(80).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/**
 * Validation schema for user registration password
 */
export const passwordSchema = z
  .string()
  .min(8, { message: 'Password must be at least 8 characters long' })
  .max(128, { message: 'Password cannot exceed 128 characters' })
  .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
  .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
  .regex(/[0-9]/, { message: 'Password must contain at least one number' })
  .regex(/[^A-Za-z0-9]/, { message: 'Password must contain at least one special character (!@#$%^&*)' });

/**
 * Validation schema for user registration
 */
export const registerUserSchema = z.object({
  email: z.string().trim().email({ message: 'Please enter a valid email address' }),
  password: passwordSchema,
  verificationCode: z.string().trim().length(6, { message: 'Verification code must be 6 digits' }),
  displayName: z.string().trim().min(2).max(30).optional(),
  alias: z.string().trim().min(2).max(30).optional(),
  useAlias: z.boolean().optional(),
});

export type RegisterUserInput = z.infer<typeof registerUserSchema>;
