import { AppRoutePath } from '#shared/types';
import { createAppRouter } from '#shell';
import type {
  AppRouteSummary,
  SrcExtractedRouteItem,
} from '#storybook/overview/dependencyGraphTypes';

interface LiveRouterNode {
  id: string;
  fullPath: string;
}

function formatComponentTitle(componentName: string): string {
  return componentName.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}

/**
 * Combines TanStack Router's live `router.routesByPath` with AST-extracted
 * route bindings from `virtual:dependency-graph` (`srcGraph.routes`) so the app
 * stays 100% free of Storybook overview metadata.
 */
export function getRegisteredRouteSummaries(
  extractedRoutes: readonly SrcExtractedRouteItem[] = []
): AppRouteSummary[] {
  const router = createAppRouter({ memoryInitialPath: AppRoutePath.HOME });
  const liveRoutesByPath = new Map(
    (Object.values(router.routesByPath) as readonly LiveRouterNode[]).map(
      (route) => [route.fullPath, route]
    )
  );

  const summaries: AppRouteSummary[] = [];

  for (const extracted of extractedRoutes) {
    const liveRoute = liveRoutesByPath.get(extracted.fullPath);
    if (!liveRoute) {
      continue;
    }

    summaries.push({
      id: liveRoute.id,
      fullPath: liveRoute.fullPath,
      parentPath: extracted.parentPath,
      title: formatComponentTitle(extracted.componentName),
      presentation: extracted.presentation,
      targetNodeId: extracted.targetNodeId,
      domainKey: extracted.domainKey,
      componentName: extracted.componentName,
      componentFile: extracted.componentFile,
      isLazy: extracted.isLazy,
      description: `${extracted.componentFile} mounted for ${liveRoute.fullPath} (${extracted.presentation})`,
      searchParamKeys: extracted.searchParamKeys,
    });
  }

  return summaries;
}
