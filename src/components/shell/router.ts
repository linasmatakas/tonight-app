import {
  createMemoryHistory,
  createRootRouteWithContext,
  createRouter,
} from '@tanstack/react-router';
import type { AppRouterContext } from '#shared/types';
import { createActivitiesRoutes } from '#domains/activities/ui/routes';
import { NotFoundRedirect, RootLayout } from './RootLayout';

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}

const rootRoute = createRootRouteWithContext<AppRouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFoundRedirect,
});

const routeTree = rootRoute.addChildren([...createActivitiesRoutes(rootRoute)]);

export interface CreateAppRouterOptions {
  onReplayIntro?: () => void;
  memoryInitialPath?: string;
}

export function createAppRouter(options?: CreateAppRouterOptions) {
  const onReplayIntro = options?.onReplayIntro ?? (() => undefined);
  const history =
    options?.memoryInitialPath !== undefined
      ? createMemoryHistory({ initialEntries: [options.memoryInitialPath] })
      : undefined;

  return createRouter({
    routeTree,
    history,
    context: { onReplayIntro },
    defaultPendingComponent: () => undefined,
  });
}
