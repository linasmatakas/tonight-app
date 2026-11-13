import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import srcGraph from 'virtual:dependency-graph';
import { BoundaryViolationsPanel } from './dependencyMap/BoundaryViolationsPanel';
import { CONNECTOR_STROKE_STYLES } from './dependencyMap/dependencyMapConfig';
import { DependencyBreadcrumbTrail } from './dependencyMap/DependencyBreadcrumbTrail';
import { DependencyMapHeader } from './dependencyMap/DependencyMapHeader';
import { DependencyTierColumn } from './dependencyMap/DependencyTierColumn';
import { useDependencyMapState } from './dependencyMap/useDependencyMapState';
import { DependencyTier } from '#storybook/overview/dependencyGraphTypes';

function SrcDependencyMapDashboard(): React.ReactElement {
  const {
    nodeById,
    violations,
    sourceAudit,
    summary,
    selectedNode,
    showTypesAndData,
    showLoc,
    hideUnconnected,
    showTransitive,
    showRulesModal,
    inspectorHeight,
    navigationTrail,
    svgLines,
    scrollViewportRef,
    boardRef,
    tier4TotalCount,
    activeSingleFeatureCount,
    activeUsedByIds,
    directCallerIds,
    transitiveCallerEntries,
    callerImpactMap,
    activeDependsOnIds,
    directDependsOnIds,
    transitiveDependsOnEntries,
    dependsImpactMap,
    usedBySet,
    dependsOnSet,
    violationRuleByNeighborId,
    selectedNodeViolations,
    selectedFileInfo,
    inspectorFlexWeights,
    tier1Groups,
    tier2Groups,
    tier3Groups,
    tier4Groups,
    actionSelectNode,
    actionClearSelection,
    actionToggleShowTypesAndData,
    actionToggleShowLoc,
    actionToggleHideUnconnected,
    actionToggleShowTransitive,
    actionToggleRulesModal,
    actionSetInspectorHeight,
    actionClearTrail,
    registerNodeRef,
  } = useDependencyMapState(srcGraph);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <DependencyMapHeader
        summary={summary}
        activeSingleFeatureCount={activeSingleFeatureCount}
        tier4TotalCount={tier4TotalCount}
        showLoc={showLoc}
        showTypesAndData={showTypesAndData}
        hideUnconnected={hideUnconnected}
        showTransitive={showTransitive}
        inspectorHeight={inspectorHeight}
        selectedNode={selectedNode}
        selectedFileInfo={selectedFileInfo}
        selectedNodeViolations={selectedNodeViolations}
        activeUsedByIds={activeUsedByIds}
        directCallerIds={directCallerIds}
        transitiveCallerEntries={transitiveCallerEntries}
        activeDependsOnIds={activeDependsOnIds}
        directDependsOnIds={directDependsOnIds}
        transitiveDependsOnEntries={transitiveDependsOnEntries}
        nodeById={nodeById}
        violationRuleByNeighborId={violationRuleByNeighborId}
        inspectorFlexWeights={inspectorFlexWeights}
        actionToggleRulesModal={actionToggleRulesModal}
        actionToggleShowLoc={actionToggleShowLoc}
        actionToggleShowTypesAndData={actionToggleShowTypesAndData}
        actionToggleHideUnconnected={actionToggleHideUnconnected}
        actionToggleShowTransitive={actionToggleShowTransitive}
        actionSetInspectorHeight={actionSetInspectorHeight}
        actionClearSelection={actionClearSelection}
        actionSelectNode={actionSelectNode}
      />

      <div
        ref={scrollViewportRef}
        className="min-h-0 flex-1 overflow-y-scroll overflow-x-hidden px-5 py-3 space-y-3 [scrollbar-gutter:stable]"
      >
        <BoundaryViolationsPanel
          showRulesModal={showRulesModal}
          violations={violations}
          sourceAudit={sourceAudit}
          nodeById={nodeById}
          actionToggleRulesModal={actionToggleRulesModal}
          actionSelectNode={actionSelectNode}
        />

        <div
          ref={boardRef}
          className={`relative grid grid-cols-1 gap-4 ${
            showTypesAndData ? 'xl:grid-cols-4' : 'xl:grid-cols-3'
          }`}
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full overflow-visible xl:block"
          >
            {svgLines.map((line) => {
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

          <DependencyTierColumn
            tier={DependencyTier.CONSUMERS}
            groups={tier1Groups}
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

          <DependencyTierColumn
            tier={DependencyTier.ORCHESTRATION}
            groups={tier2Groups}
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

          <DependencyTierColumn
            tier={DependencyTier.BUILDING_BLOCKS}
            groups={tier3Groups}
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

          {showTypesAndData ? (
            <DependencyTierColumn
              tier={DependencyTier.CONTRACTS_AND_DATA}
              groups={tier4Groups}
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
          ) : undefined}
        </div>
      </div>

      <DependencyBreadcrumbTrail
        trail={navigationTrail}
        nodeById={nodeById}
        selectedNodeId={selectedNode?.id}
        actionSelectNode={actionSelectNode}
        actionClearTrail={actionClearTrail}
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
    options: {
      bottomPanelHeight: 0,
      rightPanelWidth: 0,
    },
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof SrcDependencyMapDashboard>;

export const DependencyMap: Story = {
  name: 'Dependency Map',
};
