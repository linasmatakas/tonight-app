import React from 'react';
import { CornerDownRight, Route } from 'lucide-react';
import {
  RoutePresentation,
  type AppRouteSummary,
} from '#storybook/overview/dependencyGraphTypes';
import type { DependencyMapActions } from './useDependencyMapState';

export interface DomainRoutesStripProps {
  domainKey: string;
  routes: readonly AppRouteSummary[];
  selectedNodeId: string | undefined;
  actions: DependencyMapActions;
}

/**
 * Lightweight inline domain routing strip rendered inside a domain's Col 1 box
 * when Routes mode is enabled. Driven directly by TanStack Router + AST extraction.
 */
export const DomainRoutesStrip: React.FC<DomainRoutesStripProps> = ({
  domainKey,
  routes,
  selectedNodeId,
  actions,
}) => {
  if (routes.length === 0) {
    return undefined;
  }

  return (
    <div className="mt-2 space-y-1.5 border-t border-dashed border-sky-500/25 pt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300">
          <Route className="h-3 w-3 shrink-0 text-sky-400" />
          <span>Routes</span>
        </span>
        <code className="font-mono text-[10px] text-sky-400/70">
          (domains/{domainKey}/ui/routes.ts)
        </code>
      </div>

      <div className="space-y-1.5">
        {routes.map((route) => {
          const isModal = route.presentation === RoutePresentation.MODAL;
          const isSelected = selectedNodeId === route.targetNodeId;

          return (
            <button
              key={route.id}
              ref={actions.registerRouteRef(route.fullPath)}
              type="button"
              onClick={actions.actionSelectNode(route.targetNodeId)}
              title={`${route.title} — mounts ${route.componentFile}`}
              className={`w-full rounded-md border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? isModal
                    ? 'border-fuchsia-400/80 bg-fuchsia-950/35 ring-1 ring-fuchsia-400/30'
                    : 'border-sky-400/80 bg-sky-950/40 ring-1 ring-sky-400/30'
                  : isModal
                    ? 'border-fuchsia-500/30 bg-zinc-900/85 hover:border-fuchsia-400/70'
                    : 'border-sky-500/30 bg-zinc-900/85 hover:border-sky-400/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1 min-w-0">
                  {route.parentPath && (
                    <CornerDownRight className="h-3 w-3 shrink-0 text-fuchsia-400/80" />
                  )}
                  <code
                    className={`font-mono text-[11px] font-semibold ${
                      isModal ? 'text-fuchsia-200' : 'text-sky-200'
                    }`}
                  >
                    {route.fullPath}
                  </code>
                  <span
                    className={`rounded px-1 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                      isModal
                        ? 'border border-fuchsia-500/40 bg-fuchsia-950/50 text-fuchsia-300'
                        : 'border border-sky-500/40 bg-sky-950/50 text-sky-300'
                    }`}
                  >
                    {route.presentation}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-300">
                  <span className="text-zinc-500">→</span>
                  <span>{route.componentFile}</span>
                  {route.isLazy && (
                    <span
                      title="Lazy-loaded route component"
                      className="text-amber-300"
                    >
                      ⚡
                    </span>
                  )}
                </span>
              </div>

              {route.searchParamKeys && route.searchParamKeys.length > 0 && (
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {route.searchParamKeys.map((paramKey) => (
                    <code
                      key={paramKey}
                      className="rounded border border-zinc-800 bg-zinc-950/90 px-1 py-0.5 font-mono text-[9px] text-amber-300/90"
                    >
                      ?{paramKey}
                    </code>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
