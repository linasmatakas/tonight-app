import {
  createRoute,
  lazyRouteComponent,
  type AnyRoute,
} from '@tanstack/react-router';
import { AppRoutePath } from '#shared/types';
import { feedSearchSchema, type FeedSearchParams } from '#shared/schemas/routes';
import { ActivitiesRoutePath } from '../utils/activityRoutes';
import { MainFeed } from './MainFeed';

export function createActivitiesRoutes<TRoot extends AnyRoute>(
  rootRoute: TRoot
) {
  const feedLayoutRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: '_feed',
    validateSearch: (search: Record<string, unknown>): FeedSearchParams =>
      feedSearchSchema.parse(search),
    component: MainFeed,
  });

  const feedIndexRoute = createRoute({
    getParentRoute: () => feedLayoutRoute,
    path: AppRoutePath.HOME,
    component: () => undefined,
  });

  const activityDetailRoute = createRoute({
    getParentRoute: () => feedLayoutRoute,
    path: ActivitiesRoutePath.DETAIL,
    component: lazyRouteComponent(
      () => import('./ActivityDetailModal'),
      'ActivityDetailModal'
    ),
  });

  return [
    feedLayoutRoute.addChildren([feedIndexRoute, activityDetailRoute]),
  ] as const;
}
