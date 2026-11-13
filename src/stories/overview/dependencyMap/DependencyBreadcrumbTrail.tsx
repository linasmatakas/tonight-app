import type React from 'react';
import { ChevronRight, History, X } from 'lucide-react';
import type { SrcGraphNode } from '#storybook/overview/dependencyGraphTypes';
import { getNodeIcon } from './nodeIcons';

export interface DependencyBreadcrumbTrailProps {
  trail: string[];
  nodeById: Map<string, SrcGraphNode>;
  selectedNodeId: string | undefined;
  actionSelectNode: (nodeId: string) => () => void;
  actionClearTrail: () => void;
}

export const DependencyBreadcrumbTrail: React.FC<
  DependencyBreadcrumbTrailProps
> = ({
  trail,
  nodeById,
  selectedNodeId,
  actionSelectNode,
  actionClearTrail,
}) => {
  if (trail.length <= 1) {
    return undefined;
  }

  return (
    <div
      role="navigation"
      aria-label="Exploration trail"
      className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 max-w-[94vw] items-center gap-1.5 overflow-x-auto rounded-full border border-zinc-700/80 bg-zinc-900/95 px-3 py-1.5 shadow-2xl backdrop-blur-md transition-all"
    >
      <div className="flex shrink-0 items-center gap-1.5 border-r border-zinc-700/80 pr-2 text-[11px] font-semibold text-zinc-400">
        <History className="h-3.5 w-3.5 text-blue-400" />
        <span className="hidden sm:inline">Trail</span>
      </div>

      <div className="flex min-w-0 items-center gap-1 overflow-x-auto py-0.5">
        {trail.map((nodeId, idx) => {
          const node = nodeById.get(nodeId);
          if (!node) {
            return undefined;
          }
          const isCurrent = nodeId === selectedNodeId;
          const isLast = idx === trail.length - 1;

          return (
            <div key={`${nodeId}-${idx}`} className="flex shrink-0 items-center gap-1">
              {idx > 0 ? (
                <ChevronRight className="h-3 w-3 shrink-0 text-zinc-600" />
              ) : undefined}

              {isCurrent ? (
                <span
                  aria-current="step"
                  className="inline-flex cursor-default items-center gap-1.5 rounded-full border border-blue-500/70 bg-blue-950/80 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white shadow-sm ring-1 ring-blue-500/40 select-none"
                >
                  {getNodeIcon(node, 'h-3 w-3 shrink-0')}
                  <span className="max-w-[130px] truncate sm:max-w-[180px]">
                    {node.label}
                  </span>
                  {isLast ? (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse"
                    />
                  ) : undefined}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={actionSelectNode(node.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950/80 px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-white cursor-pointer"
                  title={`Jump back to ${node.label}`}
                >
                  {getNodeIcon(node, 'h-3 w-3 shrink-0')}
                  <span className="max-w-[130px] truncate sm:max-w-[180px]">
                    {node.label}
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={actionClearTrail}
        title="Clear exploration trail"
        className="ml-1 inline-flex shrink-0 items-center justify-center rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
        aria-label="Clear exploration trail"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
