import { z } from 'zod';
import {
  ActivityVibe,
  GenerateAiSuggestionsResponse,
  ScopeFilter,
  SuggestionItem,
  SuggestionType,
} from '#shared/types';
import { activityCategorySchema } from './common';
import { ContractDomain, createContractGroup } from './contractDsl';

export const generateAiSuggestionsRequestSchema = z.object({
  category: z.string().optional().default('movies'),
  city: z.string().optional().default('New York'),
  vibe: z.nativeEnum(ActivityVibe).optional().default(ActivityVibe.CHILL),
  scope: z.nativeEnum(ScopeFilter).optional().default(ScopeFilter.CITY),
});

export const suggestionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: activityCategorySchema,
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

export const getSuggestionStatsQuerySchema = z.object({
  city: z.string().optional(),
  region: z.string().optional(),
});

export const getSuggestionStatsResponseSchema = z.object({
  cityCount: z.number(),
  regionCount: z.number(),
  worldwideCount: z.number(),
  trendingMood: z.string(),
});

export const suggestionsContracts = createContractGroup(
  ContractDomain.SUGGESTIONS,
  '/api/suggestions',
  (r) => ({
    generateAiSuggestions: r.post('/generate', 'AI evening activity suggestions generator via Gemini Flash', {
      body: generateAiSuggestionsRequestSchema,
      response: generateAiSuggestionsResponseSchema,
    }),
    getSuggestionStats: r.get('/stats', 'Aggregate city, region, and worldwide activity counts', {
      query: getSuggestionStatsQuerySchema,
      response: getSuggestionStatsResponseSchema,
    }),
  })
);
