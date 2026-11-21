import { z } from 'zod';
import {
  ALL_FILTER,
  CityCategory,
  FeedSortOrder,
  HomeCategory,
  ScopeFilter,
} from '#shared/types';

const categoryFilterSchema = z.union([
  z.literal(ALL_FILTER),
  z.nativeEnum(CityCategory),
  z.nativeEnum(HomeCategory),
]);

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
  sort: z.nativeEnum(FeedSortOrder).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  past: optionalBooleanParamSchema,
});

export type FeedSearchParams = z.infer<typeof feedSearchSchema>;
