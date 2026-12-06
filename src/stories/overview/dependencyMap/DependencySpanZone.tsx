import React from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { DependencyTier, SrcLayerCategory, type SrcGraphNode } from '#storybook/overview/dependencyGraphTypes';
import { CATEGORY_META, TIER_THEMES } from './dependencyMapConfig';
import type { LeftZonePartition } from './dependencyMapUtils';
import { buildDomainGroupKey, DomainGroupKind } from './domainGroupProjection';
import { DependencyNodeCard } from './DependencyNodeCard';
import { DomainRoutesStrip } from './DomainRoutesStrip';
import { getCategoryIcon } from './nodeIcons';
import type { DependencyMapActions, DependencyMapSelection, DependencyMapViewState } from './useDependencyMapState';

enum GroupToggleTone {
  BLUE = 'blue',
  ORANGE = 'orange',
}

interface GroupToggleButtonProps {
  expanded: boolean;
  tone: GroupToggleTone;
  label: string;
  onClick: () => void;
}

const GroupToggleButton: React.FC<GroupToggleButtonProps> = ({ expanded, tone, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-expanded={expanded}
    title={expanded ? `Collapse ${label} into one card` : `Expand ${label} into individual cards`}
    className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
      tone === GroupToggleTone.BLUE
        ? 'border-blue-500/35 bg-blue-950/40 text-blue-200 hover:border-blue-400/70 hover:bg-blue-900/50'
        : 'border-orange-500/35 bg-orange-950/40 text-orange-200 hover:border-orange-400/70 hover:bg-orange-900/50'
    }`}
  >
    {expanded ? (
      <>
        <ChevronDown className="h-3 w-3" />
        <span>Collapse</span>
      </>
    ) : (
      <>
        <ChevronRight className="h-3 w-3" />
        <span>Expand</span>
      </>
    )}
  </button>
);

export interface DependencySpanZoneProps {
  leftZone: LeftZonePartition;
  nodeById: Map<string, SrcGraphNode>;
  view: DependencyMapViewState;
  selection: DependencyMapSelection;
  actions: DependencyMapActions;
}

export const DependencySpanZone: React.FC<DependencySpanZoneProps> = ({
  leftZone,
  nodeById,
  view,
  selection,
  actions,
}) => {
  const col1Theme = TIER_THEMES[DependencyTier.CONSUMERS];
  const col2Theme = TIER_THEMES[DependencyTier.ORCHESTRATION];
  const { shellNodes, domainGroups, serverNodes, sharedCol2Groups } = leftZone;

  return (
    <div className="relative z-10 space-y-3 xl:col-span-2">
      {/* Aligned Column 1 & Column 2 Headers */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className={col1Theme.columnSurface}>
          <div className={`border-b pb-2.5 ${col1Theme.columnDivider}`}>
            <div className={`flex items-center text-xs font-bold uppercase tracking-wider ${col1Theme.columnHeader}`}>
              <span>{col1Theme.columnTitle}</span>
            </div>
          </div>

          {/* Row 1 Col 1: App Shell */}
          {shellNodes.length > 0 ? (
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${col1Theme.groupTitle}`}>
                  {getCategoryIcon(SrcLayerCategory.SHELL, 'h-3.5 w-3.5 shrink-0')}
                  <span>{CATEGORY_META[SrcLayerCategory.SHELL].title}</span>
                </span>
                <code className={`font-mono text-[11px] ${col1Theme.groupFolder}`}>
                  ({CATEGORY_META[SrcLayerCategory.SHELL].folderHint})
                </code>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {shellNodes.map((node) => (
                  <DependencyNodeCard
                    key={node.id}
                    node={node}
                    nodeById={nodeById}
                    view={view}
                    selection={selection}
                    actions={actions}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-3 rounded-lg border border-dashed border-blue-500/20 px-3 py-3 text-center font-mono text-[11px] text-blue-400/50">
              No shell nodes match filter
            </div>
          )}
        </div>

        {/* Row 1 Col 2: Empty Alignment Header */}
        <div className={col2Theme.columnSurface}>
          <div className={`border-b pb-2.5 ${col2Theme.columnDivider}`}>
            <div className={`flex items-center text-xs font-bold uppercase tracking-wider ${col2Theme.columnHeader}`}>
              <span>{col2Theme.columnTitle}</span>
            </div>
          </div>
          <div className="mt-3 flex h-[62px] items-center justify-center rounded-lg border border-dashed border-orange-500/15 bg-orange-950/5 px-3 font-mono text-[11px] text-orange-400/45">
            Shell mounts global UI containers; Domains own Shared Store &amp; Private Logic below
          </div>
        </div>
      </div>

      {/* Row 2: Domains Spanning Columns 1 & 2 */}
      {domainGroups.length > 0 && (
        <div className="space-y-2.5 rounded-xl border border-zinc-700/50 bg-zinc-900/35 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-200">
              {getCategoryIcon(SrcLayerCategory.FEATURES, 'h-3.5 w-3.5 shrink-0 text-blue-300')}
              <span>Domains (Spanning Col 1 UI/Widgets &amp; Col 2 Shared/Private Logic)</span>
            </span>
            <code className="font-mono text-[11px] text-zinc-400">
              src/domains/&lt;domain&gt;/* · Acyclic DAG top → bottom
            </code>
          </div>

          <div className="space-y-2.5">
            {domainGroups.map((domain) => {
              const uiGroupKey = buildDomainGroupKey(DomainGroupKind.UI, domain.key);
              const widgetsGroupKey = buildDomainGroupKey(DomainGroupKind.WIDGETS, domain.key);
              const privateGroupKey = buildDomainGroupKey(DomainGroupKind.PRIVATE, domain.key);

              const uiNodes = domain.leftNodes.filter((n) => n.category === SrcLayerCategory.FEATURES);
              const widgetNodes = domain.leftNodes.filter((n) => n.category === SrcLayerCategory.WIDGETS);

              const isUiCollapsible = view.collapsibleDomainGroups.has(uiGroupKey);
              const isUiExpanded = view.expandedDomainGroups.has(uiGroupKey);
              const isWidgetsCollapsible = view.collapsibleDomainGroups.has(widgetsGroupKey);
              const isWidgetsExpanded = view.expandedDomainGroups.has(widgetsGroupKey);
              const isPrivateCollapsible = view.collapsibleDomainGroups.has(privateGroupKey);
              const isPrivateExpanded = view.expandedDomainGroups.has(privateGroupKey);
              const isPrivateCollapsedSingleton = isPrivateCollapsible && !isPrivateExpanded;

              const privateFolderNames = [
                domain.privateNodes.some((n) => n.memberFiles.some((f) => f.includes('/state/'))) ? 'state' : undefined,
                domain.privateNodes.some((n) => n.memberFiles.some((f) => f.includes('/services/')))
                  ? 'services'
                  : undefined,
                domain.privateNodes.some((n) => n.memberFiles.some((f) => f.includes('/utils/'))) ? 'utils' : undefined,
              ].filter((v): v is string => v !== undefined);
              const privateSubfolders =
                privateFolderNames.length > 1
                  ? `{${privateFolderNames.join(',')}}/*`
                  : `${privateFolderNames[0] ?? ''}/*`;

              return (
                <div key={domain.key} className="rounded-xl border border-zinc-800/90 bg-zinc-950/60 p-2.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-100">{domain.label}</span>
                      <code className="font-mono text-[11px] text-zinc-500">(domains/{domain.key}/*)</code>
                    </div>
                    <span className="rounded border border-zinc-700/70 bg-zinc-900/80 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                      {domain.relationHint}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                    {/* Domain Col 1: Grouped UI, Widgets & Inline Domain Routes */}
                    <div className="space-y-3 rounded-lg border border-blue-500/15 bg-blue-950/10 p-2.5">
                      {domain.leftNodes.length > 0 ? (
                        <>
                          {uiNodes.length > 0 && (
                            <div className="space-y-2">
                              {isUiCollapsible && (
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <div className="inline-flex items-center gap-1.5">
                                    <span
                                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${col1Theme.groupTitle}`}
                                    >
                                      {getCategoryIcon(SrcLayerCategory.FEATURES, 'h-3.5 w-3.5 shrink-0')}
                                      <span>UI</span>
                                    </span>
                                    <GroupToggleButton
                                      expanded={isUiExpanded}
                                      tone={GroupToggleTone.BLUE}
                                      label={`${domain.label} UI modules`}
                                      onClick={actions.actionToggleDomainGroup(uiGroupKey)}
                                    />
                                  </div>
                                  <code className={`font-mono text-[11px] ${col1Theme.groupFolder}`}>
                                    (domains/{domain.key}/ui/*)
                                  </code>
                                </div>
                              )}
                              <div
                                className={
                                  isUiCollapsible && isUiExpanded
                                    ? 'grid grid-cols-1 gap-2 2xl:grid-cols-2'
                                    : 'grid grid-cols-1 gap-2'
                                }
                              >
                                {uiNodes.map((node) => (
                                  <DependencyNodeCard
                                    key={node.id}
                                    node={node}
                                    nodeById={nodeById}
                                    view={view}
                                    selection={selection}
                                    actions={actions}
                                    inlineRoutes={
                                      view.showRoutes && isUiExpanded ? view.routesByNodeId.get(node.id) : undefined
                                    }
                                  />
                                ))}
                              </div>
                            </div>
                          )}

                          {widgetNodes.length > 0 && (
                            <div
                              className={
                                uiNodes.length > 0
                                  ? 'space-y-2 border-t border-dashed border-blue-500/20 pt-2.5'
                                  : 'space-y-2'
                              }
                            >
                              {isWidgetsCollapsible && (
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <div className="inline-flex items-center gap-1.5">
                                    <span
                                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${col1Theme.groupTitle}`}
                                    >
                                      {getCategoryIcon(SrcLayerCategory.WIDGETS, 'h-3.5 w-3.5 shrink-0')}
                                      <span>Widgets</span>
                                    </span>
                                    <GroupToggleButton
                                      expanded={isWidgetsExpanded}
                                      tone={GroupToggleTone.BLUE}
                                      label={`${domain.label} widget modules`}
                                      onClick={actions.actionToggleDomainGroup(widgetsGroupKey)}
                                    />
                                  </div>
                                  <code className={`font-mono text-[11px] ${col1Theme.groupFolder}`}>
                                    (domains/{domain.key}/widgets/*)
                                  </code>
                                </div>
                              )}
                              <div
                                className={
                                  isWidgetsCollapsible && isWidgetsExpanded
                                    ? 'grid grid-cols-1 gap-2 2xl:grid-cols-2'
                                    : 'grid grid-cols-1 gap-2'
                                }
                              >
                                {widgetNodes.map((node) => (
                                  <DependencyNodeCard
                                    key={node.id}
                                    node={node}
                                    nodeById={nodeById}
                                    view={view}
                                    selection={selection}
                                    actions={actions}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex min-h-[44px] items-center justify-center rounded border border-dashed border-blue-500/15 font-mono text-[11px] text-blue-400/40">
                          No UI views
                        </div>
                      )}

                      {view.showRoutes && !isUiExpanded && (
                        <DomainRoutesStrip
                          domainKey={domain.key}
                          routes={view.routesByDomainKey.get(domain.key) ?? []}
                          selectedNodeId={selection.selectedNode?.id}
                          actions={actions}
                        />
                      )}
                    </div>

                    {/* Domain Col 2: Split only into Shared (store/) and Private (state/, services/, utils/) sections */}
                    <div className="space-y-3 rounded-lg border border-orange-500/15 bg-orange-950/10 p-2.5">
                      {domain.sharedNodes.length === 0 && domain.privateNodes.length === 0 ? (
                        <div className="flex min-h-[44px] items-center justify-center rounded border border-dashed border-orange-500/15 font-mono text-[11px] text-orange-400/40">
                          No shared or private logic
                        </div>
                      ) : (
                        <>
                          {domain.sharedNodes.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-baseline justify-between gap-1">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${col2Theme.groupTitle}`}
                                >
                                  {getCategoryIcon(SrcLayerCategory.STORE, 'h-3.5 w-3.5 shrink-0')}
                                  <span>Shared</span>
                                </span>
                                <code className={`font-mono text-[11px] ${col2Theme.groupFolder}`}>
                                  (domains/{domain.key}/store/*)
                                </code>
                              </div>
                              <div className="grid grid-cols-1 gap-2 2xl:grid-cols-2">
                                {domain.sharedNodes.map((node) => (
                                  <DependencyNodeCard
                                    key={node.id}
                                    node={node}
                                    nodeById={nodeById}
                                    view={view}
                                    selection={selection}
                                    actions={actions}
                                  />
                                ))}
                              </div>
                            </div>
                          )}

                          {domain.privateNodes.length > 0 && (
                            <div
                              className={
                                domain.sharedNodes.length > 0
                                  ? 'space-y-2 border-t border-dashed border-orange-500/20 pt-2.5'
                                  : 'space-y-2'
                              }
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <div className="inline-flex items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${col2Theme.groupTitle}`}
                                  >
                                    {getCategoryIcon(SrcLayerCategory.STATE, 'h-3.5 w-3.5 shrink-0')}
                                    <span>Private</span>
                                  </span>
                                  {isPrivateCollapsible && (
                                    <GroupToggleButton
                                      expanded={isPrivateExpanded}
                                      tone={GroupToggleTone.ORANGE}
                                      label={`${domain.label} private modules`}
                                      onClick={actions.actionToggleDomainGroup(privateGroupKey)}
                                    />
                                  )}
                                </div>
                                <code className={`font-mono text-[11px] ${col2Theme.groupFolder}`}>
                                  (domains/{domain.key}/{privateSubfolders})
                                </code>
                              </div>
                              <div
                                className={
                                  isPrivateCollapsedSingleton
                                    ? 'grid grid-cols-1 gap-2'
                                    : 'grid grid-cols-1 gap-2 2xl:grid-cols-2'
                                }
                              >
                                {domain.privateNodes.map((node) => (
                                  <DependencyNodeCard
                                    key={node.id}
                                    node={node}
                                    nodeById={nodeById}
                                    view={view}
                                    selection={selection}
                                    actions={actions}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Row 3: Backend Server Singleton (Col 1) + Shared Client State/Services (Col 2) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 items-start">
        <div className={col1Theme.columnSurface}>
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${col1Theme.groupTitle}`}>
                {getCategoryIcon(SrcLayerCategory.SERVER, 'h-3.5 w-3.5 shrink-0')}
                <span>{CATEGORY_META[SrcLayerCategory.SERVER].title}</span>
              </span>
              <code className={`font-mono text-[11px] ${col1Theme.groupFolder}`}>
                ({CATEGORY_META[SrcLayerCategory.SERVER].folderHint})
              </code>
            </div>
            {serverNodes.length > 0 ? (
              <div className="grid grid-cols-1 gap-2">
                {serverNodes.map((node) => (
                  <DependencyNodeCard
                    key={node.id}
                    node={node}
                    nodeById={nodeById}
                    view={view}
                    selection={selection}
                    actions={actions}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-blue-500/20 px-3 py-3 text-center font-mono text-[11px] text-blue-400/50">
                Hidden by filter
              </div>
            )}
          </div>
        </div>

        <div className={col2Theme.columnSurface}>
          {sharedCol2Groups.length > 0 ? (
            <div className="space-y-4">
              {sharedCol2Groups.map((group) => (
                <div key={group.category} className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${col2Theme.groupTitle}`}>
                      {getCategoryIcon(group.category, 'h-3.5 w-3.5 shrink-0')}
                      <span>{group.meta.title}</span>
                    </span>
                    <code className={`font-mono text-[11px] ${col2Theme.groupFolder}`}>({group.meta.folderHint})</code>
                  </div>
                  <div className="grid grid-cols-1 gap-2 2xl:grid-cols-2">
                    {group.items.map((node) => (
                      <DependencyNodeCard
                        key={node.id}
                        node={node}
                        nodeById={nodeById}
                        view={view}
                        selection={selection}
                        actions={actions}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-orange-500/20 px-3 py-3 text-center font-mono text-[11px] text-orange-400/50">
              Hidden by filter
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
