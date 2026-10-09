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
const cityCategoryValues = Object.values(CityCategory) as [string, ...string[]];
const homeCategoryValues = Object.values(HomeCategory) as [string, ...string[]];
const allCategoryValues = [...new Set([...cityCategoryValues, ...homeCategoryValues])] as [string, ...string[]];
const vibeValues = Object.values(ActivityVibe) as [string, ...string[]];
const timeSlotValues = Object.values(TimeSlot) as [string, ...string[]];
const frequencyValues = Object.values(NotificationFrequency) as [string, ...string[]];
const permissionValues = Object.values(NotificationPermissionState) as [string, ...string[]];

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
  scope: z.nativeEnum(PlanScope).optional().default(PlanScope.CITY),
  vibe: z.enum(vibeValues).optional().default(ActivityVibe.CHILL),
  timeSlot: z
    .string()
    .optional()
    .refine(
      (val) => !val || timeSlotValues.includes(val) || /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]\s?(AM|PM)?$/i.test(val),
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
  vibe: z.enum(vibeValues).optional().default(ActivityVibe.CHILL),
  scope: z.nativeEnum(ScopeFilter).optional().default(ScopeFilter.CITY),
});

export type GenerateSuggestionsInput = z.infer<typeof generateSuggestionsSchema>;

export const pushSubscriptionSchema: z.ZodType<WebPushSubscription> = z.object({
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

export const anonymousAuthorSchema: z.ZodType<AnonymousAuthor> = z.object({
  alias: z.string(),
  avatarColor: avatarColorSchema,
  badgeIcon: z.string(),
});

export const activitySchema: z.ZodType<Activity> = z.object({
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
});

export const getActivitiesResponseSchema: z.ZodType<GetActivitiesResponse> = z.object({
  activities: z.array(activitySchema),
  activeTonightDate: z.string().optional(),
  cutoffHoursRemaining: z.number().optional(),
  mySlotsUsed: z.number().optional(),
  maxSlots: z.number().optional(),
});

export const getMyTonightActivitiesResponseSchema: z.ZodType<GetMyTonightActivitiesResponse> = z.object({
  activities: z.array(activitySchema),
});

export const addActivityResponseSchema: z.ZodType<AddActivityResponse> = z.object({
  activity: activitySchema,
  currentCount: z.number().optional(),
  remaining: z.number().optional(),
});

export const togglePlusOneResponseSchema: z.ZodType<TogglePlusOneResponse> = z.object({
  id: z.number().optional(),
  hasPlusOned: z.boolean(),
  plusOnesCount: z.number(),
  inMyTonight: z.boolean().optional(),
  currentCount: z.number().optional(),
  remaining: z.number().optional(),
});

export const deleteActivityResponseSchema: z.ZodType<DeleteActivityResponse> = z.object({
  keptForOthers: z.boolean().optional(),
  freedSlot: z.boolean().optional(),
  deletedId: z.number().optional(),
  remainingCount: z.number().optional(),
});

export const notificationPreferencesSchema: z.ZodType<NotificationPreferences> = z.object({
  time: z.string(),
  frequency: z.nativeEnum(NotificationFrequency),
  browserPermission: z.nativeEnum(NotificationPermissionState),
  timezone: z.string(),
  lastNotifiedDate: z.string().optional(),
  lastNotifiedSlot: z.string().optional(),
  pushSubscription: pushSubscriptionSchema.optional(),
});

export const userSchema: z.ZodType<User> = z.object({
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
});

export const authUserResponseSchema: z.ZodType<AuthUserResponse> = z.object({
  user: userSchema,
});

export const loginResponseSchema: z.ZodType<LoginResponse> = z.object({
  user: userSchema,
  token: z.string(),
});

export const sendVerificationCodeResponseSchema: z.ZodType<SendVerificationCodeResponse> = z.object({
  code: z.string().optional(),
  emailSent: z.boolean().optional(),
  deliveryWarning: z.string().optional(),
  error: z.string().optional(),
  retryAfter: z.number().optional(),
  deliveredViaResend: z.boolean().optional(),
  expiresInSeconds: z.number().optional(),
});

export const verifyEmailCodeResponseSchema: z.ZodType<VerifyEmailCodeResponse> = z.object({
  user: userSchema.optional(),
});

export const updateProfileResponseSchema: z.ZodType<UpdateProfileResponse> = z.object({
  user: userSchema,
});

export const updateNotificationsResponseSchema: z.ZodType<UpdateNotificationsResponse> = z.object({
  user: userSchema,
  notificationsEnabled: z.boolean(),
  notificationSettings: notificationPreferencesSchema.optional(),
});

export const regenerateAliasResponseSchema: z.ZodType<RegenerateAliasResponse> = z.object({
  alias: z.string(),
  user: userSchema.optional(),
});

export const vapidPublicKeyResponseSchema: z.ZodType<VapidPublicKeyResponse> = z.object({
  publicKey: z.string(),
});

export const generatedNotificationPayloadSchema: z.ZodType<GeneratedNotificationPayload> = z.object({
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
});

export const testNotificationResponseSchema: z.ZodType<TestNotificationResponse> = z.object({
  notification: generatedNotificationPayloadSchema,
  webPushSent: z.boolean().optional(),
  webPushError: z.string().optional(),
});

export const suggestionItemSchema: z.ZodType<SuggestionItem> = z.object({
  id: z.string(),
  title: z.string(),
  category: z.custom<ActivityCategory>((val) => isActivityCategory(val)),
  type: z.nativeEnum(SuggestionType),
  venueOrPlace: z.string(),
  vibe: z.nativeEnum(ActivityVibe),
  description: z.string(),
  badge: z.string().optional(),
  scope: z.nativeEnum(ScopeFilter).optional(),
});

export const generateAiSuggestionsResponseSchema: z.ZodType<GenerateAiSuggestionsResponse> = z.object({
  suggestions: z.array(suggestionItemSchema),
  source: z.string().optional(),
});

export const cityOptionSchema: z.ZodType<CityOption> = z.object({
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
});

export const cityAutocompleteResponseSchema: z.ZodType<CityAutocompleteResponse> = z.object({
  results: z.array(cityOptionSchema),
});

export const placeSearchResultSchema: z.ZodType<PlaceSearchResult> = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  lat: z.number(),
  lng: z.number(),
  rating: z.number().optional(),
  userRatingCount: z.number().optional(),
  category: z.string().optional(),
  source: z.nativeEnum(PlaceSource).optional(),
});

export const placeSearchResponseSchema: z.ZodType<PlaceSearchResponse> = z.object({
  results: z.array(placeSearchResultSchema),
  source: z.nativeEnum(PlaceSource).optional(),
});

export const reverseGeocodeResponseSchema: z.ZodType<ReverseGeocodeResponse> = z.object({
  city: z.string().optional(),
  region: z.string().optional(),
  country: z.string().optional(),
  displayName: z.string(),
  address: z.string().optional(),
  name: z.string().optional(),
});

export const coordinatesSchema: z.ZodType<Coordinates> = z.object({
  lat: z.number(),
  lng: z.number(),
});

export const logoutResponseSchema: z.ZodType<LogoutResponse> = z.object({}) as z.ZodType<LogoutResponse>;

