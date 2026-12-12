import { z } from 'zod';
import { ALL_FILTER, FeedSortOrder, FeedTimeWindow, FeedViewMode, ScopeFilter } from '#shared/types';
import {
  activityCategorySchema,
  optionalTrimmedString,
  parseCategoryFilterList,
  serializeCategoryFilter,
  trimmedString,
} from './common';

const FEED_QUERY_MAX_LENGTH = 100;

const categoryQueryParamSchema = z
  .union([z.string(), z.array(z.string())])
  .transform((val) => {
    const serialized = serializeCategoryFilter(parseCategoryFilterList(val));
    return serialized === ALL_FILTER ? undefined : serialized;
  })
  .optional()
  .catch(undefined);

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
  category: categoryQueryParamSchema,
  timeWindow: z.nativeEnum(FeedTimeWindow).optional().catch(undefined),
  sort: z.nativeEnum(FeedSortOrder).optional().catch(undefined),
  q: optionalTrimmedString(trimmedString().max(FEED_QUERY_MAX_LENGTH)).catch(undefined),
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
  categories: z.array(activityCategorySchema),
  timeWindow: z.nativeEnum(FeedTimeWindow),
  sort: z.nativeEnum(FeedSortOrder),
  q: z.string().max(FEED_QUERY_MAX_LENGTH),
  past: z.boolean(),
  unpinned: z.boolean(),
  view: z.nativeEnum(FeedViewMode),
});

export type FeedFilterFormValues = z.infer<typeof feedFilterFormSchema>;
