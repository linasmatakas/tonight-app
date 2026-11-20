import { useMemo } from 'react';
import { Activity, PlanScope } from '#shared/types';
import {
  findBestMatchingPlan,
  type PlanMatchOptions,
  type PlanMatchResult,
} from '../utils/planMatching';

export interface UsePlanMatchingProps {
  title: string;
  venueOrPlace?: string;
  scope?: PlanScope;
  city?: string;
  activities: readonly Activity[];
  excludeActivityIds?: readonly number[];
  options?: PlanMatchOptions;
}

export interface UsePlanMatchingReturn {
  matchingPlan: Activity | undefined;
  score: number;
  result: PlanMatchResult | undefined;
}

/**
 * Reactive hook that evaluates active plans against draft form inputs
 * using pure matching heuristics.
 */
export function usePlanMatching({
  title,
  venueOrPlace,
  scope,
  city,
  activities,
  excludeActivityIds,
  options,
}: UsePlanMatchingProps): UsePlanMatchingReturn {
  return useMemo(() => {
    const match = findBestMatchingPlan(
      {
        title,
        venueOrPlace,
        scope,
        city,
        excludeActivityIds,
      },
      activities,
      options
    );

    if (match) {
      return {
        matchingPlan: match.matchingPlan,
        score: match.score,
        result: match,
      };
    }

    return {
      matchingPlan: undefined,
      score: 0,
      result: undefined,
    };
  }, [title, venueOrPlace, scope, city, activities, excludeActivityIds, options]);
}
