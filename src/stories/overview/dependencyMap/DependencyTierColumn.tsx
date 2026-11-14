import React from 'react';
import {
  DependencyTier,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';
import { TIER_THEMES } from './dependencyMapConfig';
import type { CategoryGroup } from './dependencyMapUtils';
import { DependencyNodeCard } from './DependencyNodeCard';
import { getCategoryIcon } from './nodeIcons';
import type {
  DependencyMapActions,
  DependencyMapSelection,
  DependencyMapViewState,
} from './useDependencyMapState';

export interface DependencyTierColumnProps {
  tier: DependencyTier;
  groups: CategoryGroup[];
  nodeById: Map<string, SrcGraphNode>;
  view: DependencyMapViewState;
  selection: DependencyMapSelection;
  actions: DependencyMapActions;
}

export const DependencyTierColumn: React.FC<DependencyTierColumnProps> = ({
  tier,
  groups,
  nodeById,
  view,
  selection,
  actions,
}) => {
  const theme = TIER_THEMES[tier];

  return (
    <div className={`relative z-10 space-y-4 ${theme.columnSurface}`}>
      <div className={`border-b pb-2.5 ${theme.columnDivider}`}>
        <div
          className={`flex items-center text-xs font-bold uppercase tracking-wider ${theme.columnHeader}`}
        >
          <span>{theme.columnTitle}</span>
        </div>
      </div>

      {groups.map((group) => (
        <div key={group.category} className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${theme.groupTitle}`}
            >
              {getCategoryIcon(group.category, 'h-3.5 w-3.5 shrink-0')}
              <span>{group.meta.title}</span>
            </span>
            <code className={`font-mono text-[11px] ${theme.groupFolder}`}>
              ({group.meta.folderHint})
            </code>
          </div>

          {group.subgroups ? (
            <div className="space-y-3 rounded-lg border border-orange-500/20 bg-zinc-950/35 p-2.5">
              {group.subgroups.map((subgroup, idx) => (
                <div
                  key={subgroup.category}
                  className={
                    idx > 0
                      ? 'space-y-2 border-t border-dashed border-orange-500/20 pt-2.5'
                      : 'space-y-2'
                  }
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${theme.groupTitle}`}
                    >
                      {getCategoryIcon(subgroup.category, 'h-3 w-3 shrink-0')}
                      <span>{subgroup.meta.title}</span>
                    </span>
                    <code
                      className={`font-mono text-[10px] ${theme.groupFolder}`}
                    >
                      ({subgroup.meta.folderHint})
                    </code>
                  </div>
                  <div
                    className={
                      theme.twoSubColumnsOn2xl
                        ? 'grid grid-cols-1 gap-2 2xl:grid-cols-2'
                        : 'grid grid-cols-1 gap-2'
                    }
                  >
                    {subgroup.items.map((node) => (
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
            <div
              className={
                theme.twoSubColumnsOn2xl
                  ? 'grid grid-cols-1 gap-2 2xl:grid-cols-2'
                  : 'grid grid-cols-1 gap-2'
              }
            >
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
          )}
        </div>
      ))}
    </div>
  );
};
