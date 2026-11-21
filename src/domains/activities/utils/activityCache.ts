import {
  ALL_FILTER,
  PlanScope,
  ScopeFilter,
  type Activity,
  type CategoryFilter,
  type FeedSortOrder,
  type GetActivitiesResponse,
  type GetMyTonightActivitiesResponse,
} from '#shared/types';

export const MAX_TONIGHT_SLOTS = 3;
export const ACTIVITIES_QUERY_ROOT = ['activities'] as const;

export type ViewerKey = string | number;

export interface ActivitiesFeedQueryFilters {
  scope: ScopeFilter;
  city: string;
  region: string;
  category: CategoryFilter;
  sort: FeedSortOrder;
  userDate: string;
  q?: string;
  includePast: boolean;
}

export function buildActivitiesFeedPrefixKey(viewerKey: ViewerKey) {
  return ['activities', 'feed', viewerKey] as const;
}

export function buildActivitiesFeedQueryKey(
  viewerKey: ViewerKey,
  filters: ActivitiesFeedQueryFilters
) {
  return [
    ...buildActivitiesFeedPrefixKey(viewerKey),
    {
      scope: filters.scope,
      city: filters.city,
      region: filters.region,
      category: filters.category,
      sort: filters.sort,
      userDate: filters.userDate,
      q: filters.q ?? '',
      includePast: filters.includePast,
    },
  ] as const;
}

export function buildMyTonightQueryKey(viewerKey: ViewerKey, userDate: string) {
  return ['activities', 'my-tonight', viewerKey, userDate] as const;
}

export function buildActivityDetailPrefixKey(viewerKey: ViewerKey) {
  return ['activities', 'detail', viewerKey] as const;
}

export function buildActivityDetailQueryKey(
  viewerKey: ViewerKey,
  activityId: number
) {
  return [...buildActivityDetailPrefixKey(viewerKey), activityId] as const;
}

export function matchesFeedQueryFilters(
  activity: Activity,
  filters: ActivitiesFeedQueryFilters | undefined
): boolean {
  if (!filters) {
    return false;
  }
  if (filters.scope === ScopeFilter.HOME && activity.scope !== PlanScope.HOME) {
    return false;
  }
  if (filters.scope === ScopeFilter.CITY && activity.scope === PlanScope.HOME) {
    return false;
  }
  if (
    filters.scope !== ScopeFilter.HOME &&
    filters.city &&
    (activity.city ?? '').toLowerCase() !== filters.city.toLowerCase()
  ) {
    return false;
  }
  if (
    filters.category !== ALL_FILTER &&
    activity.category !== filters.category
  ) {
    return false;
  }
  if (filters.q) {
    const query = filters.q.toLowerCase();
    const haystack = `${activity.title} ${activity.venueOrPlace ?? ''}`.toLowerCase();
    if (!haystack.includes(query)) {
      return false;
    }
  }
  return true;
}

export function prependActivityToFeed(
  prev: GetActivitiesResponse | undefined,
  created: Activity
): GetActivitiesResponse | undefined {
  if (!prev) {
    return prev;
  }
  return {
    ...prev,
    activities: [
      created,
      ...prev.activities.filter((activity) => activity.id !== created.id),
    ],
  };
}

export function prependActivityToItinerary(
  prev: GetMyTonightActivitiesResponse | undefined,
  activity: Activity
): GetMyTonightActivitiesResponse {
  const previousActivities = prev?.activities ?? [];
  return {
    activities: [
      activity,
      ...previousActivities.filter((item) => item.id !== activity.id),
    ],
  };
}

export function removeActivityFromItinerary(
  prev: GetMyTonightActivitiesResponse | undefined,
  activityId: number
): GetMyTonightActivitiesResponse {
  const previousActivities = prev?.activities ?? [];
  return {
    activities: previousActivities.filter((item) => item.id !== activityId),
  };
}

export function applyOptimisticPlusOneToFeed(
  prev: GetActivitiesResponse | undefined,
  activityId: number,
  wasPlusOned: boolean
): GetActivitiesResponse | undefined {
  if (!prev) {
    return prev;
  }
  return {
    ...prev,
    activities: prev.activities.map((activity) =>
      activity.id === activityId
        ? {
            ...activity,
            hasPlusOned: !wasPlusOned,
            plusOnesCount: wasPlusOned
              ? Math.max(0, activity.plusOnesCount - 1)
              : activity.plusOnesCount + 1,
          }
        : activity
    ),
  };
}

export function applyServerPlusOneToFeed(
  prev: GetActivitiesResponse | undefined,
  activityId: number,
  plusOnesCount: number,
  hasPlusOned: boolean
): GetActivitiesResponse | undefined {
  if (!prev) {
    return prev;
  }
  return {
    ...prev,
    activities: prev.activities.map((activity) =>
      activity.id === activityId
        ? {
            ...activity,
            plusOnesCount,
            hasPlusOned,
          }
        : activity
    ),
  };
}
