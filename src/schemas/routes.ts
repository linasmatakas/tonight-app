import { z } from 'zod';
import {
  ALL_FILTER,
  CityCategory,
  FeedSortOrder,
  FeedTimeWindow,
  FeedViewMode,
  HomeCategory,
  ScopeFilter,
} from '#shared/types';

const FEED_QUERY_MAX_LENGTH = 100;

const categoryFilterSchema = z.union([z.literal(ALL_FILTER), z.nativeEnum(CityCategory), z.nativeEnum(HomeCategory)]);

const optionalBooleanParamSchema = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((value) => value === true || value === 'true')
  .optional()
  .catch(undefined);

/**
 * Zod contract for URL search parameters on the Tonight feed route (`/`).
 * Invalid or malformed query values fall back gracefully to `undefined`.
 */
export const feedSearchSchema = z.object({
  scope: z.nativeEnum(ScopeFilter).optional().catch(undefined),
  category: categoryFilterSchema.optional().catch(undefined),
  timeWindow: z.nativeEnum(FeedTimeWindow).optional().catch(undefined),
  sort: z.nativeEnum(FeedSortOrder).optional().catch(undefined),
  q: z.string().trim().max(FEED_QUERY_MAX_LENGTH).optional().catch(undefined),
  past: optionalBooleanParamSchema,
  unpinned: optionalBooleanParamSchema,
  view: z.nativeEnum(FeedViewMode).optional().catch(undefined),
  bounds: z
    .string()
    .regex(/^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/)
    .optional()
    .catch(undefined),
});

export type FeedSearchParams = z.infer<typeof feedSearchSchema>;

/**
 * Form validation schema backing the unified feed filter toolbar (`useAppForm`).
 * Keeps raw `q` untrimmed during live input while enforcing the shared maxLength bound.
 */
export const feedFilterFormSchema = z.object({
  scope: z.nativeEnum(ScopeFilter),
  category: categoryFilterSchema,
  timeWindow: z.nativeEnum(FeedTimeWindow),
  sort: z.nativeEnum(FeedSortOrder),
  q: z.string().max(FEED_QUERY_MAX_LENGTH),
  past: z.boolean(),
  unpinned: z.boolean(),
  view: z.nativeEnum(FeedViewMode),
});

export type FeedFilterFormValues = z.infer<typeof feedFilterFormSchema>;
