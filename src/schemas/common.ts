import { z } from 'zod';
import {
  ActivityCategory,
  ALL_ACTIVITY_CATEGORIES,
  ALL_FILTER,
  AnonymousAuthor,
  AvatarColor,
  CityCategory,
  Coordinates,
  HomeCategory,
  UserLocation,
  WebPushSubscription,
} from '#shared/types';

/**
 * Trimmed string schema helper so whitespace is stripped once at the Zod boundary.
 */
export const trimmedString = (): z.ZodString => z.string().trim();

/**
 * Optional trimmed string schema helper that normalizes empty or whitespace-only
 * strings to `undefined` while preserving JSON Schema metadata (`minLength`, `maxLength`).
 */
export const optionalTrimmedString = (
  schema: z.ZodString = trimmedString(),
): z.ZodOptional<z.ZodType<string | undefined, string | undefined>> =>
  z
    .preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), schema.optional())
    .optional() as unknown as z.ZodOptional<z.ZodType<string | undefined, string | undefined>>;

/**
 * Trimmed, lowercased email schema helper for auth and verification boundaries.
 */
export const trimmedEmail = (message: string): z.ZodString => trimmedString().toLowerCase().email({ message });

export function isActivityCategory(val: unknown): val is ActivityCategory {
  if (typeof val !== 'string') {
    return false;
  }
  return (ALL_ACTIVITY_CATEGORIES as readonly string[]).includes(val);
}

export function toActivityCategory(val: unknown, fallback: ActivityCategory = CityCategory.EAT): ActivityCategory {
  return isActivityCategory(val) ? val : fallback;
}

/**
 * Parses a category filter value (single category ID, comma-separated string, or string array)
 * into a deduplicated list of valid `ActivityCategory` values. Empty array represents `all`.
 */
export function parseCategoryFilterList(val: unknown): ActivityCategory[] {
  if (typeof val !== 'string' && !Array.isArray(val)) {
    return [];
  }
  const rawTokens = Array.isArray(val) ? val : val.split(',');
  const unique: ActivityCategory[] = [];
  for (const token of rawTokens) {
    if (typeof token !== 'string') {
      continue;
    }
    const normalized = token.trim();
    if (!normalized) {
      continue;
    }
    if (normalized === ALL_FILTER) {
      return [];
    }
    if (isActivityCategory(normalized) && !unique.includes(normalized)) {
      unique.push(normalized);
    }
  }
  return unique;
}

/**
 * Serializes selected category IDs into the canonical wire/URL string (`'all'` when empty).
 */
export function serializeCategoryFilter(categories: readonly ActivityCategory[]): string {
  const unique = Array.from(new Set(categories));
  return unique.length > 0 ? unique.join(',') : ALL_FILTER;
}

export const activityCategorySchema = z.union([
  z.nativeEnum(CityCategory),
  z.nativeEnum(HomeCategory),
]) as z.ZodType<ActivityCategory>;

export const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
}) satisfies z.ZodType<Coordinates>;

export const userLocationSchema = coordinatesSchema.extend({
  city: z.string(),
  region: z.string(),
  country: z.string(),
  displayName: z.string(),
}) satisfies z.ZodType<UserLocation>;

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
}) satisfies z.ZodType<AnonymousAuthor>;

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  expirationTime: z.number().optional(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
}) satisfies z.ZodType<WebPushSubscription>;
