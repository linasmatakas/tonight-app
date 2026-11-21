import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import srcGraph from 'virtual:dependency-graph';
import { BoundaryViolationsPanel } from './dependencyMap/BoundaryViolationsPanel';
import { CONNECTOR_STROKE_STYLES } from './dependencyMap/dependencyMapConfig';
import { DependencyBreadcrumbTrail } from './dependencyMap/DependencyBreadcrumbTrail';
import { DependencyInspectorDrawer } from './dependencyMap/DependencyInspectorDrawer';
import { DependencyMapHeader } from './dependencyMap/DependencyMapHeader';
import { DependencySpanZone } from './dependencyMap/DependencySpanZone';
import { DependencyTierColumn } from './dependencyMap/DependencyTierColumn';
import { getRegisteredRouteSummaries } from './dependencyMap/routeMapUtils';
import { useDependencyMapState } from './dependencyMap/useDependencyMapState';
import { DependencyTier } from '#storybook/overview/dependencyGraphTypes';

const REGISTERED_ROUTES = getRegisteredRouteSummaries(srcGraph.routes);

function SrcDependencyMapDashboard(): React.ReactElement {
  const { graph, view, selection, actions, scrollViewportRef, boardRef } =
    useDependencyMapState(srcGraph, REGISTERED_ROUTES);

  const rightTierColumns: Array<{
    tier: DependencyTier;
    groups: typeof graph.tier3Groups;
  }> = [
    { tier: DependencyTier.BUILDING_BLOCKS, groups: graph.tier3Groups },
    { tier: DependencyTier.CONTRACTS_AND_DATA, groups: graph.tier4Groups },
  ];

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <DependencyMapHeader
        summary={graph.summary}
        activeSingleCallerCount={graph.activeSingleCallerCount}
        typesAndDataCount={graph.typesAndDataCount}
        routeCount={REGISTERED_ROUTES.length}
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
        ref={(el) => {
          scrollViewportRef.current = el ?? undefined;
        }}
        className="min-h-0 flex-1 overflow-y-scroll overflow-x-hidden px-5 py-3 space-y-3 [scrollbar-gutter:stable]"
      >
        <BoundaryViolationsPanel
          showRulesModal={view.showRulesModal}
          violations={graph.violations}
          rules={graph.rules}
          sourceAudit={graph.sourceAudit}
          nodeById={graph.nodeById}
          actionToggleRulesModal={actions.actionToggleRulesModal}
          actionSelectNode={actions.actionSelectNode}
        />

        <div
          ref={(el) => {
            boardRef.current = el ?? undefined;
          }}
          className="relative grid grid-cols-1 gap-4 xl:grid-cols-4"
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full overflow-visible xl:block"
          >
            <defs>
              <marker
                id="route-arrow-page"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38bdf8" />
              </marker>
              <marker
                id="route-arrow-modal"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#e879f9" />
              </marker>
            </defs>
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
            {graph.routeSvgLines.map((line) => {
              const style = CONNECTOR_STROKE_STYLES[line.relation];
              return (
                <path
                  key={line.id}
                  d={line.d}
                  fill="none"
                  stroke={style.stroke}
                  strokeWidth={style.strokeWidth}
                  strokeDasharray={style.dashed ? '4 3' : undefined}
                  markerEnd={style.markerEnd}
                />
              );
            })}
          </svg>

          <DependencySpanZone
            leftZone={graph.leftZone}
            nodeById={graph.nodeById}
            view={view}
            selection={selection}
            actions={actions}
          />

          {rightTierColumns.map(({ tier, groups }) => (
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
