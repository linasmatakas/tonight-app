import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from '@tanstack/react-router';
import { createActivitiesRoutes } from '#domains/activities/ui/routes';
import { NotFoundRedirect, RootLayout } from './RootLayout';

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundRedirect,
});

const routeTree = rootRoute.addChildren([...createActivitiesRoutes(rootRoute)]);

export interface CreateAppRouterOptions {
  memoryInitialPath?: string;
}

export function createAppRouter(options?: CreateAppRouterOptions) {
  const history =
    options?.memoryInitialPath !== undefined
      ? createMemoryHistory({ initialEntries: [options.memoryInitialPath] })
      : undefined;

  return createRouter({
    routeTree,
    history,
    defaultPendingComponent: () => undefined,
  });
}
