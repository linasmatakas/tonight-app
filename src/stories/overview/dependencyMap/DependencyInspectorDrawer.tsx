import React, { useCallback, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FolderGit2,
  GripHorizontal,
} from 'lucide-react';
import {
  RoutePresentation,
  type AppRouteSummary,
} from '#storybook/overview/dependencyGraphTypes';
import {
  ScopeHealthStatus,
  type SrcGraphNode,
  type TransitiveCallerImpact,
} from '#storybook/overview/dependencyGraphTypes';
import { OverviewAlertBanner } from '#storybook/overview/overviewUi';
import { CATEGORY_META, TIER_THEMES } from './dependencyMapConfig';
import { getNodeIcon } from './nodeIcons';
import type {
  DependencyMapActions,
  DependencyMapSelection,
  DependencyMapViewState,
} from './useDependencyMapState';

interface NeighborColumnProps {
  direction: 'used-by' | 'depends-on';
  flexWeightClass: string;
  showTransitive: boolean;
  directIds: string[];
  transitiveEntries: TransitiveCallerImpact[];
  activeIds: string[];
  emptyText: string;
  headerBadge?: React.ReactNode;
  nodeById: Map<string, SrcGraphNode>;
  violationRuleByNeighborId: Map<string, string>;
  actionSelectNode: (nodeId: string) => () => void;
}

const NeighborColumn: React.FC<NeighborColumnProps> = ({
  direction,
  flexWeightClass,
  showTransitive,
  directIds,
  transitiveEntries,
  activeIds,
  emptyText,
  headerBadge,
  nodeById,
  violationRuleByNeighborId,
  actionSelectNode,
}) => {
  const isIncoming = direction === 'used-by';
  const arrowSymbol = isIncoming ? '←' : '→';
  const headerColor = isIncoming ? 'text-emerald-400' : 'text-cyan-300';
  const directBadgeStyle = isIncoming
    ? 'border-emerald-500/35 bg-emerald-950/40 text-emerald-200 hover:border-emerald-400'
    : 'border-cyan-500/35 bg-cyan-950/40 text-cyan-200 hover:border-cyan-400';
  const transitiveBadgeStyle = isIncoming
    ? 'border-teal-500/40 bg-teal-950/30 text-teal-200 hover:border-teal-400'
    : 'border-cyan-500/40 bg-cyan-950/30 text-cyan-200 hover:border-cyan-400';
  const transitiveHopColor = isIncoming ? 'text-teal-400' : 'text-cyan-400';

  const heading = isIncoming
    ? showTransitive
      ? `Blast Radius (${directIds.length} direct · ${transitiveEntries.length} transitive)`
      : `Used By (${directIds.length} direct callers)`
    : showTransitive
      ? `Dependency Tree (${directIds.length} direct · ${transitiveEntries.length} transitive)`
      : `Depends On (${directIds.length} direct modules)`;

  const renderDirectButtons = (ids: string[]) => (
    <div className="flex flex-wrap gap-1.5">
      {ids.map((id) => {
        const neighbor = nodeById.get(id);
        if (!neighbor) {
          return undefined;
        }
        const rule = violationRuleByNeighborId.get(neighbor.id);
        return (
          <button
            key={neighbor.id}
            type="button"
            onClick={actionSelectNode(neighbor.id)}
            title={rule ? `Violates rule: ${rule}` : undefined}
            className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] cursor-pointer ${
              rule
                ? 'border-rose-500/60 bg-rose-950/50 text-rose-200 hover:border-rose-400'
                : directBadgeStyle
            }`}
          >
            {getNodeIcon(neighbor, 'h-3 w-3 shrink-0')}
            <span>
              {arrowSymbol} {neighbor.label}
            </span>
            {rule ? ` (! ${rule})` : ''}
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      className={`flex min-h-0 min-w-[200px] flex-col ${
        isIncoming
          ? 'border-b border-zinc-800 pb-2.5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-3'
          : ''
      } ${flexWeightClass}`}
    >
      <div
        className={`flex shrink-0 items-center justify-between gap-2 pb-1.5 text-[11px] font-semibold ${headerColor}`}
      >
        <div className="flex items-center gap-1.5">
          {isIncoming ? (
            <ArrowLeft className="h-3.5 w-3.5" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" />
          )}
          <span>{heading}</span>
        </div>
        {headerBadge}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {activeIds.length === 0 ? (
          <span className="text-xs text-zinc-500">{emptyText}</span>
        ) : showTransitive && transitiveEntries.length > 0 ? (
          <div className="space-y-2">
            <div>
              <div
                className={`pb-1 text-[10px] font-bold uppercase tracking-wider ${
                  isIncoming ? 'text-emerald-400/80' : 'text-cyan-400/80'
                }`}
              >
                {isIncoming
                  ? `Direct Callers (${directIds.length})`
                  : `Direct Dependencies (${directIds.length})`}
              </div>
              {renderDirectButtons(directIds)}
            </div>

            <div>
              <div
                className={`pb-1 text-[10px] font-bold uppercase tracking-wider ${
                  isIncoming ? 'text-teal-300/80' : 'text-sky-300/80'
                }`}
              >
                {isIncoming
                  ? `Transitive Cascades (${transitiveEntries.length} indirect)`
                  : `Transitive Imports (${transitiveEntries.length} indirect)`}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {transitiveEntries.map(({ nodeId, hopDistance }) => {
                  const neighbor = nodeById.get(nodeId);
                  if (!neighbor) {
                    return undefined;
                  }
                  return (
                    <button
                      key={neighbor.id}
                      type="button"
                      onClick={actionSelectNode(neighbor.id)}
                      title={
                        isIncoming
                          ? `Indirect upstream dependent (${hopDistance} hops away)`
                          : `Indirect downstream dependency (${hopDistance} hops deep)`
                      }
                      className={`inline-flex items-center gap-1.5 rounded border border-dashed px-2 py-0.5 font-mono text-[11px] cursor-pointer ${transitiveBadgeStyle}`}
                    >
                      <span className={`font-semibold ${transitiveHopColor}`}>
                        +{hopDistance - 1}h
                      </span>
                      {getNodeIcon(neighbor, 'h-3 w-3 shrink-0')}
                      <span>
                        {arrowSymbol} {neighbor.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          renderDirectButtons(activeIds)
        )}
      </div>
    </div>
  );
};

export interface DependencyInspectorDrawerProps {
  nodeById: Map<string, SrcGraphNode>;
  view: DependencyMapViewState;
  selection: DependencyMapSelection;
  actions: DependencyMapActions;
}

export const DependencyInspectorDrawer: React.FC<
  DependencyInspectorDrawerProps
> = ({ nodeById, view, selection, actions }) => {
  const { showLoc, showTransitive, inspectorHeight, routesByNodeId } = view;
  const {
    selectedNode,
    selectedFileInfo,
    selectedNodeViolations,
    activeUsedByIds,
    directCallerIds,
    transitiveCallerEntries,
    activeDependsOnIds,
    directDependsOnIds,
    transitiveDependsOnEntries,
    violationRuleByNeighborId,
    inspectorFlexWeights,
  } = selection;
  const { actionSetInspectorHeight, actionSelectNode } = actions;

  const [isDragging, setIsDragging] = useState(false);

  const listenStartDrag = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDragging(true);
      const startY = e.clientY;
      const startHeight = inspectorHeight;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        actionSetInspectorHeight(startHeight + (moveEvent.clientY - startY));
      };

      const handleMouseUp = () => {
        setIsDragging(false);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };

      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    },
    [inspectorHeight, actionSetInspectorHeight]
  );

  const actionResetHeight = useCallback(() => {
    actionSetInspectorHeight(112);
  }, [actionSetInspectorHeight]);

  return (
    <>
      <div
        style={{ height: `${inspectorHeight}px` }}
        className="flex flex-col gap-3 lg:flex-row overflow-hidden"
      >
        {selectedNode ? (
          <>
            <div
              className={`flex min-h-0 min-w-[260px] flex-col border-b border-zinc-800 pb-2.5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-3 ${inspectorFlexWeights.col1FlexWeight}`}
            >
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 pb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                      TIER_THEMES[selectedNode.tier].tierBadge
                    }`}
                  >
                    Col {selectedNode.tier} ·{' '}
                    {CATEGORY_META[selectedNode.category].title}
                  </span>
                  {getNodeIcon(selectedNode, 'h-3.5 w-3.5 shrink-0')}
                  <span className="truncate font-mono text-xs font-bold text-white">
                    {selectedNode.label}
                  </span>
                  {showLoc ? (
                    <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                      ({selectedNode.totalLoc} LOC)
                    </span>
                  ) : undefined}

                  {selectedNode.isDynamicImport ? (
                    <span className="shrink-0 rounded border border-amber-500/40 bg-amber-950/40 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                      ⚡{' '}
                      {selectedNode.dynamicFiles &&
                      selectedNode.dynamicFiles.length > 0
                        ? selectedNode.dynamicFiles.length ===
                          selectedNode.memberFiles.length
                          ? `Lazy Chunk (${selectedNode.dynamicFiles.length} file${selectedNode.dynamicFiles.length > 1 ? 's' : ''}${showLoc && selectedNode.dynamicLoc ? ` · ${selectedNode.dynamicLoc}L` : ''})`
                          : `Lazy Split (${selectedNode.dynamicFiles.length}/${selectedNode.memberFiles.length} files${showLoc && selectedNode.dynamicLoc ? ` · ${selectedNode.dynamicLoc}L` : ''})`
                        : 'Dynamic Import'}
                    </span>
                  ) : undefined}
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] ${
                    TIER_THEMES[selectedNode.tier].prefixBadge
                  }`}
                >
                  <FolderGit2 className="h-3 w-3" />
                  <span>{selectedFileInfo.folderPrefix}</span>
                </span>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto pr-1 space-y-1.5">
                <div className="flex flex-wrap gap-1">
                  {selectedFileInfo.fileEntries.map((entry) => {
                    const nodeRoutes = routesByNodeId.get(selectedNode.id);
                    const matchedRoute: AppRouteSummary | undefined =
                      nodeRoutes?.find(
                        (r) => r.componentFile === entry.shortName
                      );
                    const isModalRoute =
                      matchedRoute?.presentation === RoutePresentation.MODAL;

                    return (
                      <code
                        key={entry.fullPath}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[11px] ${
                          matchedRoute
                            ? isModalRoute
                              ? 'border-fuchsia-500/50 bg-fuchsia-950/35 text-fuchsia-100'
                              : 'border-sky-500/50 bg-sky-950/35 text-sky-100'
                            : entry.isDynamic
                              ? 'border-amber-500/50 bg-amber-950/40 text-amber-200'
                              : 'border-zinc-800 bg-zinc-950/90 text-zinc-300'
                        }`}
                      >
                        {matchedRoute ? (
                          <span
                            className={`mr-1 font-semibold ${
                              isModalRoute ? 'text-fuchsia-300' : 'text-sky-300'
                            }`}
                          >
                            {matchedRoute.fullPath} →
                          </span>
                        ) : undefined}
                        {entry.isDynamic ? (
                          <span className="mr-1 font-semibold text-amber-400">
                            ⚡ lazy
                          </span>
                        ) : undefined}
                        {entry.shortName}
                        {showLoc ? (
                          <span
                            className={
                              entry.isDynamic
                                ? 'ml-1 text-amber-400/80'
                                : 'ml-1 text-zinc-400'
                            }
                          >
                            · {entry.loc}L
                          </span>
                        ) : undefined}
                      </code>
                    );
                  })}
                </div>

                {selectedNodeViolations.length > 0 ? (
                  <div className="space-y-1 pt-0.5">
                    {selectedNodeViolations.map((v, idx) => (
                      <OverviewAlertBanner
                        key={`${v.ruleName}-${idx}`}
                        className="px-2 py-1 font-mono text-[11px]"
                      >
                        <div>
                          <span className="font-bold text-rose-300">
                            [{v.ruleName}]
                          </span>{' '}
                          <span className="text-rose-200/90">
                            {v.fromPath} → {v.toPath}
                          </span>
                        </div>
                        {v.comment ? (
                          <div className="mt-0.5 font-sans text-[10px] text-rose-200/80">
                            {v.comment}
                          </div>
                        ) : undefined}
                      </OverviewAlertBanner>
                    ))}
                  </div>
                ) : undefined}
              </div>
            </div>

            <NeighborColumn
              direction="used-by"
              flexWeightClass={inspectorFlexWeights.col2FlexWeight}
              showTransitive={showTransitive}
              directIds={directCallerIds}
              transitiveEntries={transitiveCallerEntries}
              activeIds={activeUsedByIds}
              emptyText={
                selectedNode.scopeStatus === ScopeHealthStatus.CONSUMER
                  ? 'Top-level entry / feature slice'
                  : '0 callers (Unused)'
              }
              headerBadge={
                selectedNode.scopeStatus === ScopeHealthStatus.SINGLE_CALLER ? (
                  <span className="rounded bg-yellow-950/60 px-1.5 py-0.5 font-mono text-[11px] text-yellow-300">
                    {selectedNode.scopeBadgeLabel}
                  </span>
                ) : undefined
              }
              nodeById={nodeById}
              violationRuleByNeighborId={violationRuleByNeighborId}
              actionSelectNode={actionSelectNode}
            />

            <NeighborColumn
              direction="depends-on"
              flexWeightClass={inspectorFlexWeights.col3FlexWeight}
              showTransitive={showTransitive}
              directIds={directDependsOnIds}
              transitiveEntries={transitiveDependsOnEntries}
              activeIds={activeDependsOnIds}
              emptyText="Zero downstream dependencies (leaf foundation)"
              nodeById={nodeById}
              violationRuleByNeighborId={violationRuleByNeighborId}
              actionSelectNode={actionSelectNode}
            />
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-zinc-500">
            Click any card below to inspect its member files, upstream callers
            (Used By), downstream dependencies (Depends On), and any boundary
            violations.
          </div>
        )}
      </div>

      <button
        type="button"
        aria-label="Resize inspector panel height"
        onMouseDown={listenStartDrag}
        onDoubleClick={actionResetHeight}
        title="Drag up/down to adjust inspector height (Double-click to reset to default)"
        className={`group -mx-5 -mb-2 mt-1.5 flex h-2.5 w-[calc(100%+2.5rem)] cursor-row-resize items-center justify-center border-0 border-t border-zinc-800/80 p-0 transition-colors ${
          isDragging ? 'bg-blue-600/30' : 'bg-zinc-950/40 hover:bg-zinc-800/60'
        }`}
      >
        <GripHorizontal className="h-3 w-4 text-zinc-600 transition-colors group-hover:text-zinc-300" />
      </button>
    </>
  );
};
