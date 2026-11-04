import { Activity, PlanScope } from '#shared/types';

export interface PlanMatchQuery {
  title: string;
  venueOrPlace?: string;
  scope?: PlanScope;
  city?: string;
  excludeActivityIds?: readonly number[];
}

export interface PlanMatchOptions {
  venueExactMatchScore?: number;
  venuePartialMatchScore?: number;
  sharedKeywordWeight?: number;
  titleInclusionScore?: number;
  homeSharedKeywordBonus?: number;
  matchThreshold?: number;
  stopWords?: Set<string>;
}

export interface PlanMatchResult {
  matchingPlan: Activity;
  score: number;
}

export type PlanMatchServiceResult =
  | { data: PlanMatchResult | undefined; error?: undefined; ok: true }
  | { data?: undefined; error: string; ok: false };

export const DEFAULT_PLAN_STOP_WORDS = new Set([
  'the', 'and', 'with', 'for', 'from', 'that', 'this', 'some', 'have', 'tonight',
  'after', 'around', 'into', 'like', 'just', 'going', 'doing', 'plan', 'night',
  'time', 'more', 'over', 'then', 'them', 'they', 'what', 'when', 'will',
  'about', 'out', 'hour', 'hours', 'room', 'spot'
]);

export const DEFAULT_PLAN_MATCH_OPTIONS: Required<PlanMatchOptions> = {
  venueExactMatchScore: 60,
  venuePartialMatchScore: 45,
  sharedKeywordWeight: 30,
  titleInclusionScore: 50,
  homeSharedKeywordBonus: 35,
  matchThreshold: 35,
  stopWords: DEFAULT_PLAN_STOP_WORDS,
};

/**
 * Normalizes input text into searchable semantic keywords by stripping punctuation
 * and filtering out common stop words.
 */
export function extractPlanKeywords(
  text: string,
  stopWords: Set<string> = DEFAULT_PLAN_STOP_WORDS
): string[] {
  if (!text) {
    return [];
  }

  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
}

/**
 * Calculates a match score between a proposed plan query and a candidate activity.
 */
export function calculatePlanMatchScore(
  query: PlanMatchQuery,
  candidate: Activity,
  options?: PlanMatchOptions
): number {
  const mergedOptions: Required<PlanMatchOptions> = {
    ...DEFAULT_PLAN_MATCH_OPTIONS,
    ...options,
  };

  const cleanTitle = (query.title || '').trim().toLowerCase();
  const cleanVenue = (query.venueOrPlace || '').trim().toLowerCase();

  let score = 0;
  const actTitle = candidate.title.toLowerCase();
  const actVenue = (candidate.venueOrPlace || '').toLowerCase();

  const isUserHome = query.scope === PlanScope.HOME;
  const isActHome = candidate.scope === PlanScope.HOME;

  // Venue similarity
  if (!isUserHome && !isActHome && cleanVenue && actVenue) {
    if (cleanVenue === actVenue) {
      score += mergedOptions.venueExactMatchScore;
    } else if (cleanVenue.includes(actVenue) || actVenue.includes(cleanVenue)) {
      score += mergedOptions.venuePartialMatchScore;
    }
  }

  // Keyword intersection
  const titleKeywords = extractPlanKeywords(cleanTitle, mergedOptions.stopWords);
  const actKeywords = extractPlanKeywords(actTitle, mergedOptions.stopWords);
  const sharedKeywords = titleKeywords.filter((w) => actKeywords.includes(w));
  if (sharedKeywords.length > 0) {
    score += sharedKeywords.length * mergedOptions.sharedKeywordWeight;
  }

  // Substring inclusion
  if (cleanTitle.length >= 5 && actTitle.includes(cleanTitle)) {
    score += mergedOptions.titleInclusionScore;
  } else if (actTitle.length >= 5 && cleanTitle.includes(actTitle)) {
    score += mergedOptions.titleInclusionScore;
  }

  // Home-specific keyword boost
  if (isUserHome && isActHome && sharedKeywords.length > 0) {
    score += mergedOptions.homeSharedKeywordBonus;
  }

  return score;
}

/**
 * Scans candidate activities to locate the best matching plan exceeding the score threshold.
 * Designed to run locally against active plans now, and ready to be backed by /api/activities/match later.
 */
export function findBestMatchingPlan(
  query: PlanMatchQuery,
  candidates: readonly Activity[],
  options?: PlanMatchOptions
): PlanMatchServiceResult {
  try {
    const cleanTitle = (query.title || '').trim().toLowerCase();
    const cleanVenue = (query.venueOrPlace || '').trim().toLowerCase();

    if (cleanTitle.length < 3 && cleanVenue.length < 3) {
      return { ok: true, data: undefined };
    }

    const mergedOptions: Required<PlanMatchOptions> = {
      ...DEFAULT_PLAN_MATCH_OPTIONS,
      ...options,
    };

    const excludeSet = new Set(query.excludeActivityIds || []);
    const isUserHome = query.scope === PlanScope.HOME;
    const targetCity = query.city?.trim().toLowerCase();

    let bestMatch: Activity | undefined = undefined;
    let highestScore = 0;

    for (const act of candidates) {
      if (act.isExpired || act.isAuthor || act.hasPlusOned) {
        continue;
      }
      if (excludeSet.has(act.id)) {
        continue;
      }

      const isActHome = act.scope === PlanScope.HOME;
      if (isUserHome !== isActHome) {
        continue;
      }

      if (!isUserHome && targetCity && act.city?.trim().toLowerCase() !== targetCity) {
        continue;
      }

      const score = calculatePlanMatchScore(query, act, mergedOptions);

      if (score > highestScore) {
        highestScore = score;
        bestMatch = act;
      }
    }

    if (highestScore >= mergedOptions.matchThreshold && bestMatch) {
      return {
        ok: true,
        data: {
          matchingPlan: bestMatch,
          score: highestScore,
        },
      };
    }

    return { ok: true, data: undefined };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Plan matching calculation failed',
    };
  }
}

export const planMatchingService = {
  extractPlanKeywords,
  calculatePlanMatchScore,
  findBestMatchingPlan,
};
