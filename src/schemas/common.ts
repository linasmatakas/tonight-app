import { z } from 'zod';
import {
  ActivityCategory,
  ALL_ACTIVITY_CATEGORIES,
  AnonymousAuthor,
  AvatarColor,
  CityCategory,
  Coordinates,
  HomeCategory,
  WebPushSubscription,
} from '#shared/types';

export function isActivityCategory(val: unknown): val is ActivityCategory {
  if (typeof val !== 'string') {
    return false;
  }
  return (ALL_ACTIVITY_CATEGORIES as readonly string[]).includes(val);
}

export function toActivityCategory(
  val: unknown,
  fallback: ActivityCategory = CityCategory.DINING
): ActivityCategory {
  return isActivityCategory(val) ? val : fallback;
}

export const activityCategorySchema = z.union([
  z.nativeEnum(CityCategory),
  z.nativeEnum(HomeCategory),
]) as z.ZodType<ActivityCategory>;

export const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
}) satisfies z.ZodType<Coordinates>;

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

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  expirationTime: z.number().optional(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
}) satisfies z.ZodType<WebPushSubscription>;
