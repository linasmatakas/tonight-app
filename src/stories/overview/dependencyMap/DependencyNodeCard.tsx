import React from 'react';
import {
  DependencyTier,
  ScopeHealthStatus,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';
import { getNodeIcon } from './nodeIcons';

export interface DependencyNodeCardProps {
  node: SrcGraphNode;
  selectedNode: SrcGraphNode | undefined;
  usedBySet: Set<string>;
  dependsOnSet: Set<string>;
  callerImpactMap?: Map<string, number>;
  dependsImpactMap?: Map<string, number>;
  violationRuleByNeighborId: Map<string, string>;
  nodeById: Map<string, SrcGraphNode>;
  showTypesAndData: boolean;
  showLoc: boolean;
  registerNodeRef: (
    nodeId: string
  ) => (element: Parameters<React.RefCallback<HTMLButtonElement>>[0]) => void;
  actionSelectNode: (nodeId: string) => () => void;
}

export const DependencyNodeCard: React.FC<DependencyNodeCardProps> = ({
  node,
  selectedNode,
  usedBySet,
  dependsOnSet,
  callerImpactMap,
  dependsImpactMap,
  violationRuleByNeighborId,
  nodeById,
  showTypesAndData,
  showLoc,
  registerNodeRef,
  actionSelectNode,
}) => {
  const isSelected = selectedNode?.id === node.id;
  const isUsedBy = usedBySet.has(node.id);
  const isDependsOn = dependsOnSet.has(node.id);
  const violationRule = violationRuleByNeighborId.get(node.id);
  const callerHop = callerImpactMap?.get(node.id);
  const isTransitiveCaller = callerHop !== undefined && callerHop > 1;
  const depHop = dependsImpactMap?.get(node.id);
  const isTransitiveDep = depHop !== undefined && depHop > 1;

  const isDimmed =
    selectedNode !== undefined && !isSelected && !isUsedBy && !isDependsOn;

  let cardStyle =
    'border-zinc-800/90 bg-zinc-900/90 hover:border-zinc-700 hover:bg-zinc-900';

  if (isSelected) {
    cardStyle =
      'border-white bg-zinc-800/95 ring-2 ring-white/25 shadow-lg shadow-black/50';
  } else if (violationRule) {
    cardStyle =
      'border-rose-500/80 bg-rose-950/35 ring-1 ring-rose-500/35 shadow-md';
  } else if (isTransitiveCaller) {
    cardStyle =
      'border-teal-500/50 border-dashed bg-teal-950/20 ring-1 ring-teal-500/20';
  } else if (isUsedBy) {
    cardStyle =
      'border-emerald-500/75 bg-emerald-950/30 ring-1 ring-emerald-500/25';
  } else if (isTransitiveDep) {
    cardStyle =
      'border-cyan-500/50 border-dashed bg-cyan-950/20 ring-1 ring-cyan-500/20';
  } else if (isDependsOn) {
    cardStyle = 'border-cyan-400/75 bg-cyan-950/30 ring-1 ring-cyan-400/25';
  } else if (node.violationCount > 0) {
    cardStyle = 'border-rose-500/45 bg-rose-950/15';
  } else if (node.scopeStatus === ScopeHealthStatus.UNUSED) {
    cardStyle = 'border-rose-500/40 bg-rose-950/15';
  }

  const visibleDepsCount = showTypesAndData
    ? node.dependsOnIds.length
    : node.dependsOnIds.filter(
        (id) =>
          nodeById.get(id)?.tier !== DependencyTier.CONTRACTS_AND_DATA
      ).length;

  const dynamicCount = node.dynamicFiles?.length ?? 1;

  return (
    <button
      key={node.id}
      ref={registerNodeRef(node.id)}
      type="button"
      onClick={actionSelectNode(node.id)}
      className={`group relative w-full rounded-lg border px-2.5 py-2 text-left transition-none cursor-pointer ${cardStyle} ${
        isDimmed ? 'opacity-25 hover:opacity-75' : 'opacity-100'
      }`}
    >
      {/* Row 1: Clean Label + Dynamic Status Badges (Selected, Caller, Dependency, Violation) */}
      <div className="flex min-h-[1.25rem] items-center justify-between gap-1.5 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          {getNodeIcon(node, 'h-3.5 w-3.5 shrink-0')}
          <span className="truncate font-mono text-xs font-semibold text-zinc-100">
            {node.label}
          </span>
        </div>

        {isSelected ? (
          <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] font-bold leading-tight text-white">
            Selected
          </span>
        ) : violationRule ? (
          <span
            title={`Violates rule: ${violationRule}`}
            className="shrink-0 rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[11px] font-bold leading-tight text-rose-300"
          >
            ! Violation
          </span>
        ) : isTransitiveCaller ? (
          <span className="shrink-0 font-mono text-[11px] font-semibold leading-tight text-teal-300">
            ← +{callerHop - 1}h
          </span>
        ) : isUsedBy ? (
          <span className="shrink-0 font-mono text-[11px] font-semibold leading-tight text-emerald-400">
            ← Caller
          </span>
        ) : isTransitiveDep ? (
          <span className="shrink-0 font-mono text-[11px] font-semibold leading-tight text-cyan-300">
            → +{depHop - 1}h
          </span>
        ) : isDependsOn ? (
          <span className="shrink-0 font-mono text-[11px] font-semibold leading-tight text-cyan-300">
            → Dep
          </span>
        ) : undefined}
      </div>

      {/* Row 2+: Sublabel, Metrics, Dynamic Import Chunks & Scope Badges (wraps flexibly) */}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-zinc-400">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="font-mono text-[11px] text-zinc-500">
            {node.sublabel}
          </span>
          {showLoc ? (
            <span className="font-mono text-[11px] text-zinc-300">
              · {node.totalLoc} LOC
            </span>
          ) : undefined}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
          {node.isDynamicImport ? (
            <span className="shrink-0 rounded border border-amber-500/40 bg-amber-950/40 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
              ⚡{' '}
              {showLoc && node.dynamicLoc
                ? `lazy (${dynamicCount}f · ${node.dynamicLoc}L)`
                : `lazy (${dynamicCount}f)`}
            </span>
          ) : undefined}

          {node.tier === DependencyTier.CONSUMERS ? (
            <span className="text-cyan-300/90">
              {visibleDepsCount} deps · {node.memberFiles.length} files
            </span>
          ) : node.scopeStatus === ScopeHealthStatus.SINGLE_CALLER ? (
            <span
              title={`${node.scopeBadgeLabel} — only 1 module imports this`}
              className="font-semibold text-yellow-300"
            >
              {node.scopeBadgeLabel}
            </span>
          ) : node.scopeStatus === ScopeHealthStatus.SHARED ? (
            <span className="text-emerald-400">{node.scopeBadgeLabel}</span>
          ) : (
            <span className="font-semibold text-rose-400">
              {node.scopeBadgeLabel}
            </span>
          )}
        </div>
      </div>
    </button>
  );
};
