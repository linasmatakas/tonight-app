import {
  createMemoryHistory,
  createRootRouteWithContext,
  createRouter,
} from '@tanstack/react-router';
import { createActivitiesRoutes } from '#domains/activities/ui/routes';
import { NotFoundRedirect, RootLayout } from './RootLayout';

export interface AppRouterContext {
  onReplayIntro: () => void;
}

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
