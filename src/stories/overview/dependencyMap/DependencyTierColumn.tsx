import React from 'react';
import { Database, Layers } from 'lucide-react';
import {
  DependencyTier,
  type SrcGraphNode,
} from '#storybook/overview/dependencyGraphTypes';
import { TIER_THEMES } from './dependencyMapConfig';
import type { CategoryGroup } from './dependencyMapUtils';
import { DependencyNodeCard } from './DependencyNodeCard';
import { getCategoryIcon } from './nodeIcons';

export interface DependencyTierColumnProps {
  tier: DependencyTier;
  groups: CategoryGroup[];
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

export const DependencyTierColumn: React.FC<DependencyTierColumnProps> = ({
  tier,
  groups,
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
  const theme = TIER_THEMES[tier];
  const HeaderIcon =
    tier === DependencyTier.CONTRACTS_AND_DATA ? Database : Layers;

  return (
    <div className={`relative z-10 space-y-4 ${theme.columnSurface}`}>
      <div className={`border-b pb-2.5 ${theme.columnDivider}`}>
        <div
          className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${theme.columnHeader}`}
        >
          <HeaderIcon className="h-4 w-4" />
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
                selectedNode={selectedNode}
                usedBySet={usedBySet}
                dependsOnSet={dependsOnSet}
                callerImpactMap={callerImpactMap}
                dependsImpactMap={dependsImpactMap}
                violationRuleByNeighborId={violationRuleByNeighborId}
                nodeById={nodeById}
                showTypesAndData={showTypesAndData}
                showLoc={showLoc}
                registerNodeRef={registerNodeRef}
                actionSelectNode={actionSelectNode}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
