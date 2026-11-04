import { z } from 'zod';
import {
  CityCategory,
  HomeCategory,
  ActivityCategory,
  ALL_ACTIVITY_CATEGORIES,
  ScopeFilter,
  PlanScope,
  ActivityVibe,
  TimeSlot,
  SuggestionType,
  PlaceSource,
  NotificationFrequency,
  NotificationPermissionState,
  AvatarColor,
  AnonymousAuthor,
  Activity,
  GetActivitiesResponse,
  GetMyTonightActivitiesResponse,
  AddActivityResponse,
  TogglePlusOneResponse,
  DeleteActivityResponse,
  NotificationPreferences,
  WebPushSubscription,
  User,
  AuthUserResponse,
  LoginResponse,
  SendVerificationCodeResponse,
  VerifyEmailCodeResponse,
  UpdateProfileResponse,
  UpdateNotificationsResponse,
  RegenerateAliasResponse,
  VapidPublicKeyResponse,
  GeneratedNotificationPayload,
  TestNotificationResponse,
  SuggestionItem,
  GenerateAiSuggestionsResponse,
  CityOption,
  CityAutocompleteResponse,
  PlaceSearchResult,
  PlaceSearchResponse,
  ReverseGeocodeResponse,
  Coordinates,
  LogoutResponse,
} from '#shared/types';

import { isCategoryValidForScope } from '#shared/data/categories';

/**
 * Type guard: safely validates whether an unknown or string value is an ActivityCategory
 */
export function isActivityCategory(val: unknown): val is ActivityCategory {
  if (typeof val !== 'string') {
    return false;
  }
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
const vibeValues = Object.values(ActivityVibe) as [string, ...string[]];
const frequencyValues = Object.values(NotificationFrequency) as [string, ...string[]];
const permissionValues = Object.values(NotificationPermissionState) as [string, ...string[]];

export const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
}) satisfies z.ZodType<Coordinates>;

const createActivityCommonSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, { message: 'Plan must be at least 3 characters' })
    .max(140, { message: 'Plan must be 140 characters or less' }),
  category: z.nativeEnum(CityCategory).or(z.nativeEnum(HomeCategory)),
  scope: z.nativeEnum(PlanScope).default(PlanScope.CITY),
  vibe: z.nativeEnum(ActivityVibe).default(ActivityVibe.CHILL),
  timeSlot: z.nativeEnum(TimeSlot).optional(),
  venueOrPlace: z.string().trim().max(100, { message: 'Location must be 100 characters or less' }).optional(),
  venueAddress: z.string().trim().max(200, { message: 'Address must be 200 characters or less' }).optional(),
  useAlias: z.boolean().default(true),
});

const validateScopeCategory = (data: { category?: ActivityCategory; scope: PlanScope }) =>
  isCategoryValidForScope(data.category, data.scope);

const scopeCategoryError = {
  path: ['category'],
  message: 'Selected category does not match the chosen plan scope',
};

/**
 * Client form validation schema for AddActivityModal
 */
export const createActivityFormSchema = createActivityCommonSchema
  .extend({
    coords: coordinatesSchema.optional(),
  })
  .refine(validateScopeCategory, scopeCategoryError);

export type CreateActivityFormInput = z.infer<typeof createActivityFormSchema>;

/**
 * Full API validation schema for creating a new tonight activity
 */
export const createActivitySchema = createActivityCommonSchema
  .extend({
    description: z
      .string()
      .trim()
      .max(500, { message: 'Description cannot exceed 500 characters' })
      .optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    city: z.string().trim().max(80).optional(),
    region: z.string().trim().max(80).optional(),
    country: z.string().trim().max(80).optional(),
  })
  .refine(validateScopeCategory, scopeCategoryError);

export type CreateActivityInput = z.infer<typeof createActivitySchema>;

/**
 * Validation schema for AI suggestions query
 */
export const generateSuggestionsSchema = z.object({
  category: z.string().optional().default('movies'),
  city: z.string().optional().default('New York'),
  vibe: z.enum(vibeValues).optional().default(ActivityVibe.CHILL),
  scope: z.nativeEnum(ScopeFilter).optional().default(ScopeFilter.CITY),
});

export type GenerateSuggestionsInput = z.infer<typeof generateSuggestionsSchema>;

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  expirationTime: z.number().optional(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
}) satisfies z.ZodType<WebPushSubscription>;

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
  displayName: z.string().max(30, { message: 'Display name cannot exceed 30 characters' }).optional().or(z.literal('')),
  anonymousAlias: z
    .string()
    .trim()
    .min(2, { message: 'Alias must be at least 2 characters' })
    .max(30, { message: 'Alias cannot exceed 30 characters' }),
  useAlias: z.boolean().default(true),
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
 * Validation schema for user authentication/login
 */
export const loginUserSchema = z.object({
  email: z.string().trim().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

export type LoginUserInput = z.infer<typeof loginUserSchema>;

/**
 * Validation schema for user registration
 */
export const registerUserSchema = z.object({
  email: z.string().trim().email({ message: 'Please enter a valid email address' }),
  password: passwordSchema,
  verificationCode: z.string().trim().length(6, { message: 'Verification code must be 6 digits' }),
  displayName: z.string().trim().min(2).max(30).optional(),
  alias: z.string().trim().min(2).max(30).optional(),
  useAlias: z.boolean().default(true),
});

export type RegisterUserInput = z.infer<typeof registerUserSchema>;

// ==========================================
// Response Schemas for Type-Safe Date Revival & Domain Contracts
// ==========================================

export const avatarColorSchema: z.ZodType<AvatarColor> = z.preprocess((val) => {
  if (typeof val === 'string') {
    const cleaned = val.replace(/^bg-/, '').replace(/-\d+$/, '').trim().toLowerCase();
    const validColors = Object.values(AvatarColor) as string[];
    if (validColors.includes(cleaned)) {
      return cleaned;
    }
  }
  return val || AvatarColor.VIOLET;
}, z.nativeEnum(AvatarColor)) as z.ZodType<AvatarColor>;

export const anonymousAuthorSchema = z.object({
  alias: z.string(),
  avatarColor: avatarColorSchema,
  badgeIcon: z.string(),
}) satisfies z.ZodType<AnonymousAuthor>;

export const activitySchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().optional(),
  category: z.custom<ActivityCategory>((val) => isActivityCategory(val)),
  venueOrPlace: z.string().optional(),
  venueAddress: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  city: z.string().optional(),
  region: z.string().optional(),
  country: z.string().optional(),
  scope: z.nativeEnum(PlanScope).optional(),
  timeSlot: z.nativeEnum(TimeSlot).optional(),
  vibe: z.nativeEnum(ActivityVibe).optional(),
  plusOnesCount: z.number(),
  hasPlusOned: z.boolean().optional(),
  isAuthor: z.boolean().optional(),
  usedAlias: z.boolean().optional(),
  anonymousAuthor: anonymousAuthorSchema,
  createdAt: z.coerce.date(),
  date: z.string(),
  isExpired: z.boolean().optional(),
}) satisfies z.ZodType<Activity>;

export const getActivitiesResponseSchema = z.object({
  activities: z.array(activitySchema),
  activeTonightDate: z.string().optional(),
  cutoffHoursRemaining: z.number().optional(),
  mySlotsUsed: z.number().optional(),
  maxSlots: z.number().optional(),
}) satisfies z.ZodType<GetActivitiesResponse>;

export const getMyTonightActivitiesResponseSchema = z.object({
  activities: z.array(activitySchema),
}) satisfies z.ZodType<GetMyTonightActivitiesResponse>;

export const addActivityResponseSchema = z.object({
  activity: activitySchema,
  currentCount: z.number().optional(),
  remaining: z.number().optional(),
}) satisfies z.ZodType<AddActivityResponse>;

export const togglePlusOneResponseSchema = z.object({
  id: z.number().optional(),
  hasPlusOned: z.boolean(),
  plusOnesCount: z.number(),
  inMyTonight: z.boolean().optional(),
  currentCount: z.number().optional(),
  remaining: z.number().optional(),
}) satisfies z.ZodType<TogglePlusOneResponse>;

export const deleteActivityResponseSchema = z.object({
  keptForOthers: z.boolean().optional(),
  freedSlot: z.boolean().optional(),
  deletedId: z.number().optional(),
  remainingCount: z.number().optional(),
}) satisfies z.ZodType<DeleteActivityResponse>;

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

export const authUserResponseSchema = z.object({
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

export const vapidPublicKeyResponseSchema = z.object({
  publicKey: z.string(),
}) satisfies z.ZodType<VapidPublicKeyResponse>;

export const generatedNotificationPayloadSchema = z.object({
  title: z.string(),
  body: z.string(),
  icon: z.string(),
  badge: z.string(),
  tag: z.string(),
  data: z.object({
    url: z.string(),
    slot: z.string().optional(),
    city: z.string().optional(),
  }),
  timestamp: z.number(),
}) satisfies z.ZodType<GeneratedNotificationPayload>;

export const testNotificationResponseSchema = z.object({
  notification: generatedNotificationPayloadSchema,
  webPushSent: z.boolean().optional(),
  webPushError: z.string().optional(),
}) satisfies z.ZodType<TestNotificationResponse>;

export const suggestionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.custom<ActivityCategory>((val) => isActivityCategory(val)),
  type: z.nativeEnum(SuggestionType),
  venueOrPlace: z.string(),
  vibe: z.nativeEnum(ActivityVibe),
  description: z.string(),
  badge: z.string().optional(),
  scope: z.nativeEnum(ScopeFilter).optional(),
}) satisfies z.ZodType<SuggestionItem>;

export const generateAiSuggestionsResponseSchema = z.object({
  suggestions: z.array(suggestionItemSchema),
  source: z.string().optional(),
}) satisfies z.ZodType<GenerateAiSuggestionsResponse>;

export const cityOptionSchema = z.object({
  city: z.string(),
  region: z.string(),
  country: z.string(),
  displayName: z.string(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  timezone: z.string().optional(),
  currency: z.string().optional(),
  currencySymbol: z.string().optional(),
  peakEveningHour: z.string().optional(),
  tagline: z.string().optional(),
}) satisfies z.ZodType<CityOption>;

export const cityAutocompleteResponseSchema = z.object({
  results: z.array(cityOptionSchema),
}) satisfies z.ZodType<CityAutocompleteResponse>;

export const placeSearchResultSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  lat: z.number(),
  lng: z.number(),
  rating: z.number().optional(),
  userRatingCount: z.number().optional(),
  category: z.string().optional(),
  source: z.nativeEnum(PlaceSource).optional(),
}) satisfies z.ZodType<PlaceSearchResult>;

export const placeSearchResponseSchema = z.object({
  results: z.array(placeSearchResultSchema),
  source: z.nativeEnum(PlaceSource).optional(),
}) satisfies z.ZodType<PlaceSearchResponse>;

export const reverseGeocodeResponseSchema = z.object({
  city: z.string().optional(),
  region: z.string().optional(),
  country: z.string().optional(),
  displayName: z.string(),
  address: z.string().optional(),
  name: z.string().optional(),
}) satisfies z.ZodType<ReverseGeocodeResponse>;

export const logoutResponseSchema = z.object({}) satisfies z.ZodType<LogoutResponse>;

