import React, { useCallback, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  FileCode2,
  FolderGit2,
  GripHorizontal,
  HelpCircle,
  Network,
  RotateCcw,
} from 'lucide-react';
import {
  DependencyTier,
  ScopeHealthStatus,
  type BoundaryViolationItem,
  type SelectedFileEntry,
  type SrcDependencyGraphPayload,
  type SrcGraphNode,
} from '#storybook/helpers/dependencyGraphTypes';
import { CATEGORY_META, TIER_THEMES } from './dependencyMapConfig';
import { getNodeIcon } from './nodeIcons';

export interface DependencyMapHeaderProps {
  summary: SrcDependencyGraphPayload['summary'];
  activeSingleFeatureCount: number;
  tier4TotalCount: number;
  showLoc: boolean;
  showTypesAndData: boolean;
  hideUnconnected: boolean;
  showTransitive: boolean;
  inspectorHeight: number;
  selectedNode: SrcGraphNode | undefined;
  selectedFileInfo: {
    folderPrefix: string;
    fileEntries: SelectedFileEntry[];
  };
  selectedNodeViolations: BoundaryViolationItem[];
  activeUsedByIds: string[];
  directCallerIds: string[];
  transitiveCallerEntries: { nodeId: string; hopDistance: number }[];
  activeDependsOnIds: string[];
  directDependsOnIds: string[];
  transitiveDependsOnEntries: { nodeId: string; hopDistance: number }[];
  nodeById: Map<string, SrcGraphNode>;
  violationRuleByNeighborId: Map<string, string>;
  inspectorFlexWeights: {
    col1FlexWeight: string;
    col2FlexWeight: string;
    col3FlexWeight: string;
  };
  actionToggleRulesModal: () => void;
  actionToggleShowLoc: () => void;
  actionToggleShowTypesAndData: () => void;
  actionToggleHideUnconnected: () => void;
  actionToggleShowTransitive: () => void;
  actionSetInspectorHeight: (height: number) => void;
  actionClearSelection: () => void;
  actionSelectNode: (nodeId: string) => () => void;
}

export const DependencyMapHeader: React.FC<DependencyMapHeaderProps> = ({
  summary,
  activeSingleFeatureCount,
  tier4TotalCount,
  showLoc,
  showTypesAndData,
  hideUnconnected,
  showTransitive,
  inspectorHeight,
  selectedNode,
  selectedFileInfo,
  selectedNodeViolations,
  activeUsedByIds,
  directCallerIds,
  transitiveCallerEntries,
  activeDependsOnIds,
  directDependsOnIds,
  transitiveDependsOnEntries,
  nodeById,
  violationRuleByNeighborId,
  inspectorFlexWeights,
  actionToggleRulesModal,
  actionToggleShowLoc,
  actionToggleShowTypesAndData,
  actionToggleHideUnconnected,
  actionToggleShowTransitive,
  actionSetInspectorHeight,
  actionClearSelection,
  actionSelectNode,
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const listenStartDrag = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDragging(true);
      const startY = e.clientY;
      const startHeight = inspectorHeight;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const delta = moveEvent.clientY - startY;
        actionSetInspectorHeight(startHeight + delta);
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
    <div className="z-30 shrink-0 border-b border-zinc-800 bg-zinc-900/90 px-5 py-2 backdrop-blur-md">
      {/* Compact Single-Strip Header + Controls + Legend (40% Left · 20% Smack Center Legend · 40% Right with wrap flexibility) */}
      <div className="flex min-h-[2.25rem] flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-2 xl:grid xl:grid-cols-[40%_20%_40%] xl:gap-0">
        {/* Left 40%: Title + Metrics (Flexibly wraps without cutting off content) */}
        <div className="flex flex-wrap items-center justify-start gap-x-3 gap-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-blue-400 shrink-0" />
            <h1 className="m-0 text-sm font-bold tracking-tight text-white whitespace-nowrap">
              Source Code Dependency &amp; Scoping Map
            </h1>
          </div>

          <span aria-hidden="true" className="text-zinc-700 shrink-0">
            |
          </span>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs tabular-nums">
            <span className="text-zinc-300 whitespace-nowrap">
              {summary.totalSrcFiles} files
              {showLoc ? ` (${summary.totalLoc.toLocaleString()} LOC)` : ''}
            </span>
            <span aria-hidden="true" className="text-zinc-700 shrink-0">
              ·
            </span>
            <span className="font-semibold text-yellow-300 whitespace-nowrap">
              {activeSingleFeatureCount} single-caller items
            </span>
            <span aria-hidden="true" className="text-zinc-700 shrink-0">
              ·
            </span>
            <span
              className={`whitespace-nowrap ${
                summary.unusedCount === 0
                  ? 'text-zinc-400'
                  : 'font-semibold text-rose-400'
              }`}
            >
              {summary.unusedCount} unused
            </span>
            <span aria-hidden="true" className="text-zinc-700 shrink-0">
              ·
            </span>
            <button
              type="button"
              onClick={actionToggleRulesModal}
              title="Click to inspect detected Boundary Violations and architectural rules"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-sans text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                summary.violationCount === 0
                  ? 'border-zinc-800 bg-zinc-950/80 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-800'
                  : 'border-rose-500/60 bg-rose-950/50 text-rose-300 hover:border-rose-400'
              }`}
            >
              {summary.violationCount === 0 ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              )}
              <span>{summary.violationCount} Boundary Violations</span>
              <HelpCircle className="h-3 w-3 text-zinc-400" />
            </button>
          </div>
        </div>

        {/* Center 20%: Connection Type Legend with Lines (Dead Center) */}
        <div className="hidden xl:flex items-center justify-center gap-4 text-xs font-medium whitespace-nowrap min-w-0">
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <span
              aria-hidden="true"
              className="inline-block h-0.5 w-4 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50"
            />
            <span>Used By</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-cyan-300">
            <span
              aria-hidden="true"
              className="inline-block h-0.5 w-4 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50"
            />
            <span>Depends On</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-400">
            <span
              aria-hidden="true"
              className="inline-block h-0.5 w-4 border-b-2 border-dashed border-rose-400 shadow-sm shadow-rose-400/40"
            />
            <span>Violation</span>
          </span>
        </div>

        {/* Right 40%: Toggles + Permanent Selection Controls (Flexible wrap without clipping) */}
        <div className="flex flex-wrap items-center justify-end gap-2 min-w-0">
          <button
            type="button"
            onClick={actionToggleShowLoc}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              showLoc
                ? 'border-zinc-500 bg-zinc-800 text-white'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            <FileCode2 className="h-3.5 w-3.5 text-zinc-300" />
            <span>{showLoc ? 'LOC: On' : 'LOC: Off'}</span>
          </button>

          <button
            type="button"
            onClick={actionToggleShowTypesAndData}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              showTypesAndData
                ? 'border-violet-500/70 bg-violet-950/50 text-violet-200'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            <Database className="h-3.5 w-3.5 text-violet-400" />
            <span>
              {showTypesAndData
                ? `4. Types & Data: On (${tier4TotalCount})`
                : `4. Types & Data: Off (${tier4TotalCount})`}
            </span>
          </button>

          <div
            className={`flex items-center gap-1.5 ${
              selectedNode
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-30 pointer-events-none select-none'
            }`}
          >
            <button
              type="button"
              disabled={!selectedNode}
              onClick={actionToggleShowTransitive}
              title="Toggle Transitive Impact Blast Radius: see all indirect callers affected by this module"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showTransitive && selectedNode
                  ? 'border-amber-500/70 bg-amber-950/60 text-amber-200'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400'
              } ${selectedNode ? 'cursor-pointer hover:border-zinc-700 hover:text-zinc-200' : 'cursor-not-allowed'}`}
            >
              <span>{showTransitive ? 'Radius: Transitive' : 'Radius: Direct'}</span>
            </button>

            <button
              type="button"
              disabled={!selectedNode}
              onClick={actionToggleHideUnconnected}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-medium transition-colors whitespace-nowrap ${
                hideUnconnected && selectedNode
                  ? 'border-white/60 bg-zinc-800 text-white'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-300'
              } ${selectedNode ? 'cursor-pointer hover:bg-zinc-800' : 'cursor-not-allowed'}`}
            >
              {hideUnconnected ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Show All</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Isolate</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!selectedNode}
              onClick={actionClearSelection}
              className={`inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-xs text-zinc-300 whitespace-nowrap ${
                selectedNode ? 'cursor-pointer hover:bg-zinc-800' : 'cursor-not-allowed'
              }`}
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Adjustable-Height Selected Node Inspector (1st Col: Node, Files & Violations, 2nd Col: Used By, 3rd Col: Depends On) */}
      <div
        style={{ height: `${inspectorHeight}px` }}
        className="flex flex-col gap-3 pt-2 lg:flex-row overflow-hidden"
      >
        {selectedNode ? (
          <>
            {/* 1st Column: Selected Node Name, Folder Prefix, Stripped Files, and Active Violations */}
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
                  {selectedFileInfo.fileEntries.map((entry) => (
                    <code
                      key={entry.fullPath}
                      className={`rounded border px-1.5 py-0.5 font-mono text-[11px] ${
                        entry.isDynamic
                          ? 'border-amber-500/50 bg-amber-950/40 text-amber-200'
                          : 'border-zinc-800 bg-zinc-950/90 text-zinc-300'
                      }`}
                    >
                      {entry.isDynamic ? (
                        <span className="mr-1 font-semibold text-amber-400">
                          ⚡ lazy chunk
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
                  ))}
                </div>

                {selectedNodeViolations.length > 0 ? (
                  <div className="space-y-1 pt-0.5">
                    {selectedNodeViolations.map((v, idx) => (
                      <div
                        key={`${v.ruleName}-${idx}`}
                        className="flex items-start gap-1.5 rounded border border-rose-500/45 bg-rose-950/40 px-2 py-1 font-mono text-[11px] text-rose-200"
                      >
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-rose-400" />
                        <div className="min-w-0">
                          <span className="font-bold text-rose-300">
                            [{v.ruleName}]
                          </span>{' '}
                          <span className="text-rose-200/90">
                            {v.fromPath} → {v.toPath}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : undefined}
              </div>
            </div>

            {/* 2nd Column: Used By (Upstream Callers & Transitive Blast Radius) */}
            <div
              className={`flex min-h-0 min-w-[200px] flex-col border-b border-zinc-800 pb-2.5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-3 ${inspectorFlexWeights.col2FlexWeight}`}
            >
              <div className="flex shrink-0 items-center justify-between gap-2 pb-1.5 text-[11px] font-semibold text-emerald-400">
                <div className="flex items-center gap-1.5">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>
                    {showTransitive
                      ? `Blast Radius (${directCallerIds.length} direct · ${transitiveCallerEntries.length} transitive)`
                      : `Used By (${directCallerIds.length} direct callers)`}
                  </span>
                </div>
                {selectedNode.scopeStatus === ScopeHealthStatus.SINGLE_CALLER ? (
                  <span className="rounded bg-yellow-950/60 px-1.5 py-0.5 font-mono text-[11px] text-yellow-300">
                    {selectedNode.scopeBadgeLabel}
                  </span>
                ) : undefined}
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {activeUsedByIds.length === 0 ? (
                  <span className="text-xs text-zinc-500">
                    {selectedNode.tier === DependencyTier.CONSUMERS
                      ? 'Top-level entry / feature slice'
                      : '0 callers (Unused)'}
                  </span>
                ) : showTransitive && transitiveCallerEntries.length > 0 ? (
                  <div className="space-y-2">
                    <div>
                      <div className="pb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400/80">
                        Direct Callers ({directCallerIds.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {directCallerIds.map((callerId) => {
                          const caller = nodeById.get(callerId);
                          if (!caller) {
                            return undefined;
                          }
                          const rule = violationRuleByNeighborId.get(caller.id);
                          return (
                            <button
                              key={caller.id}
                              type="button"
                              onClick={actionSelectNode(caller.id)}
                              title={rule ? `Violates rule: ${rule}` : undefined}
                              className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] cursor-pointer ${
                                rule
                                  ? 'border-rose-500/60 bg-rose-950/50 text-rose-200 hover:border-rose-400'
                                  : 'border-emerald-500/35 bg-emerald-950/40 text-emerald-200 hover:border-emerald-400'
                              }`}
                            >
                              {getNodeIcon(caller, 'h-3 w-3 shrink-0')}
                              <span>← {caller.label}</span>
                              {rule ? ` (! ${rule})` : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="pb-1 text-[10px] font-bold uppercase tracking-wider text-teal-300/80">
                        Transitive Cascades ({transitiveCallerEntries.length} indirect)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {transitiveCallerEntries.map(
                          ({ nodeId, hopDistance }) => {
                            const caller = nodeById.get(nodeId);
                            if (!caller) {
                              return undefined;
                            }
                            return (
                              <button
                                key={caller.id}
                                type="button"
                                onClick={actionSelectNode(caller.id)}
                                title={`Indirect upstream dependent (${hopDistance} hops away)`}
                                className="inline-flex items-center gap-1.5 rounded border border-dashed border-teal-500/40 bg-teal-950/30 px-2 py-0.5 font-mono text-[11px] text-teal-200 hover:border-teal-400 cursor-pointer"
                              >
                                <span className="font-semibold text-teal-400">
                                  +{hopDistance - 1}h
                                </span>
                                {getNodeIcon(caller, 'h-3 w-3 shrink-0')}
                                <span>← {caller.label}</span>
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {activeUsedByIds.map((callerId) => {
                      const caller = nodeById.get(callerId);
                      if (!caller) {
                        return undefined;
                      }
                      const rule = violationRuleByNeighborId.get(caller.id);
                      return (
                        <button
                          key={caller.id}
                          type="button"
                          onClick={actionSelectNode(caller.id)}
                          title={rule ? `Violates rule: ${rule}` : undefined}
                          className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] cursor-pointer ${
                            rule
                              ? 'border-rose-500/60 bg-rose-950/50 text-rose-200 hover:border-rose-400'
                              : 'border-emerald-500/35 bg-emerald-950/40 text-emerald-200 hover:border-emerald-400'
                          }`}
                        >
                          {getNodeIcon(caller, 'h-3 w-3 shrink-0')}
                          <span>← {caller.label}</span>
                          {rule ? ` (! ${rule})` : ''}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 3rd Column: Depends On (Downstream Dependencies & Transitive Imports) */}
            <div
              className={`flex min-h-0 min-w-[200px] flex-col ${inspectorFlexWeights.col3FlexWeight}`}
            >
              <div className="flex shrink-0 items-center gap-1.5 pb-1.5 text-[11px] font-semibold text-cyan-300">
                <ArrowRight className="h-3.5 w-3.5" />
                <span>
                  {showTransitive
                    ? `Dependency Tree (${directDependsOnIds.length} direct · ${transitiveDependsOnEntries.length} transitive)`
                    : `Depends On (${directDependsOnIds.length} direct modules)`}
                </span>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {activeDependsOnIds.length === 0 ? (
                  <span className="text-xs text-zinc-500">
                    Zero downstream dependencies (leaf foundation)
                  </span>
                ) : showTransitive && transitiveDependsOnEntries.length > 0 ? (
                  <div className="space-y-2">
                    <div>
                      <div className="pb-1 text-[10px] font-bold uppercase tracking-wider text-cyan-400/80">
                        Direct Dependencies ({directDependsOnIds.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {directDependsOnIds.map((targetId) => {
                          const target = nodeById.get(targetId);
                          if (!target) {
                            return undefined;
                          }
                          const rule = violationRuleByNeighborId.get(target.id);
                          return (
                            <button
                              key={target.id}
                              type="button"
                              onClick={actionSelectNode(target.id)}
                              title={rule ? `Violates rule: ${rule}` : undefined}
                              className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] cursor-pointer ${
                                rule
                                  ? 'border-rose-500/60 bg-rose-950/50 text-rose-200 hover:border-rose-400'
                                  : 'border-cyan-500/35 bg-cyan-950/40 text-cyan-200 hover:border-cyan-400'
                              }`}
                            >
                              {getNodeIcon(target, 'h-3 w-3 shrink-0')}
                              <span>→ {target.label}</span>
                              {rule ? ` (! ${rule})` : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="pb-1 text-[10px] font-bold uppercase tracking-wider text-sky-300/80">
                        Transitive Imports ({transitiveDependsOnEntries.length} indirect)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {transitiveDependsOnEntries.map(
                          ({ nodeId, hopDistance }) => {
                            const target = nodeById.get(nodeId);
                            if (!target) {
                              return undefined;
                            }
                            return (
                              <button
                                key={target.id}
                                type="button"
                                onClick={actionSelectNode(target.id)}
                                title={`Indirect downstream dependency (${hopDistance} hops deep)`}
                                className="inline-flex items-center gap-1.5 rounded border border-dashed border-cyan-500/40 bg-cyan-950/30 px-2 py-0.5 font-mono text-[11px] text-cyan-200 hover:border-cyan-400 cursor-pointer"
                              >
                                <span className="font-semibold text-cyan-400">
                                  +{hopDistance - 1}h
                                </span>
                                {getNodeIcon(target, 'h-3 w-3 shrink-0')}
                                <span>→ {target.label}</span>
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {activeDependsOnIds.map((targetId) => {
                      const target = nodeById.get(targetId);
                      if (!target) {
                        return undefined;
                      }
                      const rule = violationRuleByNeighborId.get(target.id);
                      return (
                        <button
                          key={target.id}
                          type="button"
                          onClick={actionSelectNode(target.id)}
                          title={rule ? `Violates rule: ${rule}` : undefined}
                          className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] cursor-pointer ${
                            rule
                              ? 'border-rose-500/60 bg-rose-950/50 text-rose-200 hover:border-rose-400'
                              : 'border-cyan-500/35 bg-cyan-950/40 text-cyan-200 hover:border-cyan-400'
                          }`}
                        >
                          {getNodeIcon(target, 'h-3 w-3 shrink-0')}
                          <span>→ {target.label}</span>
                          {rule ? ` (! ${rule})` : ''}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-zinc-500">
            Click any card below to inspect its member files, upstream callers
            (Used By), downstream dependencies (Depends On), and any boundary
            violations.
          </div>
        )}
      </div>

      {/* Interactive Height Resizer Bar */}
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
    </div>
  );
};
