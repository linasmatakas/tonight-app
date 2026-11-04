import { useMemo } from 'react';
import { Activity, PlanScope } from '#shared/types';
import {
  planMatchingService,
  PlanMatchOptions,
  PlanMatchResult,
} from '#shared/services/planMatchingService';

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
 * Reactive hook that synchronizes form inputs with planMatchingService,
 * evaluating in-memory active plans and prepared for future backend query delegation.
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
    const serviceResult = planMatchingService.findBestMatchingPlan(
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

    if (serviceResult.ok && serviceResult.data) {
      return {
        matchingPlan: serviceResult.data.matchingPlan,
        score: serviceResult.data.score,
        result: serviceResult.data,
      };
    }

    return {
      matchingPlan: undefined,
      score: 0,
      result: undefined,
    };
  }, [title, venueOrPlace, scope, city, activities, excludeActivityIds, options]);
}
