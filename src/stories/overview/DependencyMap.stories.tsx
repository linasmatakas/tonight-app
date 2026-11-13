import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import srcGraph from 'virtual:dependency-graph';
import { BoundaryViolationsPanel } from './dependencyMap/BoundaryViolationsPanel';
import { CONNECTOR_STROKE_STYLES } from './dependencyMap/dependencyMapConfig';
import { DependencyBreadcrumbTrail } from './dependencyMap/DependencyBreadcrumbTrail';
import { DependencyInspectorDrawer } from './dependencyMap/DependencyInspectorDrawer';
import { DependencyMapHeader } from './dependencyMap/DependencyMapHeader';
import { DependencyTierColumn } from './dependencyMap/DependencyTierColumn';
import { useDependencyMapState } from './dependencyMap/useDependencyMapState';
import { DependencyTier } from '#storybook/overview/dependencyGraphTypes';

function SrcDependencyMapDashboard(): React.ReactElement {
  const { graph, view, selection, actions, scrollViewportRef, boardRef } =
    useDependencyMapState(srcGraph);

  const tierColumns: Array<{
    tier: DependencyTier;
    groups: typeof graph.tier1Groups;
  }> = [
    { tier: DependencyTier.CONSUMERS, groups: graph.tier1Groups },
    { tier: DependencyTier.ORCHESTRATION, groups: graph.tier2Groups },
    { tier: DependencyTier.BUILDING_BLOCKS, groups: graph.tier3Groups },
    ...(view.showTypesAndData
      ? [{ tier: DependencyTier.CONTRACTS_AND_DATA, groups: graph.tier4Groups }]
      : []),
  ];

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <DependencyMapHeader
        summary={graph.summary}
        activeSingleFeatureCount={graph.activeSingleFeatureCount}
        tier4TotalCount={graph.tier4TotalCount}
        hasSelectedNode={selection.selectedNode !== undefined}
        view={view}
        actions={actions}
      >
        <DependencyInspectorDrawer
          nodeById={graph.nodeById}
          view={view}
          selection={selection}
          actions={actions}
        />
      </DependencyMapHeader>

      <div
        ref={scrollViewportRef}
        className="min-h-0 flex-1 overflow-y-scroll overflow-x-hidden px-5 py-3 space-y-3 [scrollbar-gutter:stable]"
      >
        <BoundaryViolationsPanel
          showRulesModal={view.showRulesModal}
          violations={graph.violations}
          sourceAudit={graph.sourceAudit}
          nodeById={graph.nodeById}
          actionToggleRulesModal={actions.actionToggleRulesModal}
          actionSelectNode={actions.actionSelectNode}
        />

        <div
          ref={boardRef}
          className={`relative grid grid-cols-1 gap-4 ${
            view.showTypesAndData ? 'xl:grid-cols-4' : 'xl:grid-cols-3'
          }`}
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full overflow-visible xl:block"
          >
            {graph.svgLines.map((line) => {
              const style = CONNECTOR_STROKE_STYLES[line.relation];
              return (
                <path
                  key={line.id}
                  d={line.d}
                  fill="none"
                  stroke={style.stroke}
                  strokeWidth={style.strokeWidth}
                  strokeDasharray={style.dashed ? '4 4' : undefined}
                />
              );
            })}
          </svg>

          {tierColumns.map(({ tier, groups }) => (
            <DependencyTierColumn
              key={tier}
              tier={tier}
              groups={groups}
              nodeById={graph.nodeById}
              view={view}
              selection={selection}
              actions={actions}
            />
          ))}
        </div>
      </div>

      <DependencyBreadcrumbTrail
        trail={selection.navigationTrail}
        nodeById={graph.nodeById}
        selectedNodeId={selection.selectedNode?.id}
        actionSelectNode={actions.actionSelectNode}
        actionClearTrail={actions.actionClearTrail}
      />
    </div>
  );
}

const meta: Meta<typeof SrcDependencyMapDashboard> = {
  title: 'Overview/Dependency Map',
  component: SrcDependencyMapDashboard,
  parameters: {
    controls: { disable: true },
    actions: { disable: true },
    interactions: { disable: true },
    a11y: { disable: true },
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof SrcDependencyMapDashboard>;

export const DependencyMap: Story = {
  name: 'Dependency Map',
};
