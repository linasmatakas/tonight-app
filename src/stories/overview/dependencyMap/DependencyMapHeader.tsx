import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  FileCode2,
  HelpCircle,
  Layers,
  Network,
  RotateCcw,
  Route,
} from 'lucide-react';
import type { SrcDependencyGraphPayload } from '#storybook/overview/dependencyGraphTypes';
import { OverviewHeader } from '#storybook/overview/OverviewHeader';
import { OverviewFilterButton } from '#storybook/overview/overviewUi';
import type { DependencyMapActions, DependencyMapViewState } from './useDependencyMapState';

export interface DependencyMapHeaderProps {
  summary: SrcDependencyGraphPayload['summary'];
  activeSingleCallerCount: number;
  typesAndDataCount: number;
  routeCount: number;
  hasSelectedNode: boolean;
  view: DependencyMapViewState;
  actions: DependencyMapActions;
  children?: React.ReactNode;
}

export const DependencyMapHeader: React.FC<DependencyMapHeaderProps> = ({
  summary,
  activeSingleCallerCount,
  typesAndDataCount,
  routeCount,
  hasSelectedNode,
  view,
  actions,
  children,
}) => (
  <OverviewHeader
    icon={<Network className="h-4 w-4 text-blue-400 shrink-0" />}
    title="Source Code Dependency & Scoping Map"
    metrics={[
      <span key="files" className="text-zinc-300 whitespace-nowrap">
        {summary.totalSrcFiles} files
        {view.showLoc ? ` (${summary.totalLoc.toLocaleString()} LOC)` : ''}
      </span>,
      <span
        key="single-caller"
        title="Counted across individual file modules (including ui/ and widgets/ modules even when grouped)"
        className="font-semibold text-yellow-300 whitespace-nowrap cursor-help"
      >
        {activeSingleCallerCount} single-caller items
      </span>,
      <span
        key="unused"
        className={`whitespace-nowrap ${summary.unusedCount === 0 ? 'text-zinc-400' : 'font-semibold text-rose-400'}`}
      >
        {summary.unusedCount} unused
      </span>,
      <button
        key="violations"
        type="button"
        onClick={actions.actionToggleRulesModal}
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
      </button>,
    ]}
    centerContent={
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
        {view.showRoutes && (
          <span className="inline-flex items-center gap-1.5 text-sky-300">
            <span
              aria-hidden="true"
              className="inline-block h-0.5 w-4 rounded-full bg-sky-400 shadow-sm shadow-sky-400/50"
            />
            <span>Route →</span>
          </span>
        )}
      </div>
    }
    rightContent={
      <div className="flex flex-wrap items-center justify-end gap-2 min-w-0">
        <OverviewFilterButton
          active={view.showRoutes}
          activeClassName="border-sky-500/70 bg-sky-950/50 text-sky-200"
          title="Toggle live TanStack Router routes overlay on top of the dependency map"
          onClick={actions.actionToggleShowRoutes}
        >
          <Route className="h-3.5 w-3.5 text-sky-400" />
          <span>{view.showRoutes ? `Routes: On (${routeCount})` : `Routes: Off (${routeCount})`}</span>
        </OverviewFilterButton>

        <OverviewFilterButton active={view.showLoc} onClick={actions.actionToggleShowLoc}>
          <FileCode2 className="h-3.5 w-3.5 text-zinc-300" />
          <span>{view.showLoc ? 'LOC: On' : 'LOC: Off'}</span>
        </OverviewFilterButton>

        {view.collapsibleDomainGroups.size > 0 && (
          <OverviewFilterButton
            active={view.allDomainGroupsExpanded}
            activeClassName="border-orange-500/70 bg-orange-950/50 text-orange-200"
            title="Expand or collapse all domain UI, Widgets, and Private logic groups"
            onClick={actions.actionToggleAllDomainGroups}
          >
            <Layers className="h-3.5 w-3.5 text-orange-400" />
            <span>{view.allDomainGroupsExpanded ? 'Domains: Expanded' : 'Domains: Grouped'}</span>
          </OverviewFilterButton>
        )}

        <OverviewFilterButton
          active={view.showTypesAndData}
          activeClassName="border-violet-500/70 bg-violet-950/50 text-violet-200"
          onClick={actions.actionToggleShowTypesAndData}
        >
          <Database className="h-3.5 w-3.5 text-violet-400" />
          <span>
            {view.showTypesAndData
              ? `Types & Data: On (${typesAndDataCount})`
              : `Types & Data: Off (${typesAndDataCount})`}
          </span>
        </OverviewFilterButton>

        <div
          className={`flex items-center gap-1.5 ${
            hasSelectedNode ? 'opacity-100 pointer-events-auto' : 'opacity-30 pointer-events-none select-none'
          }`}
        >
          <OverviewFilterButton
            active={Boolean(view.showTransitive && hasSelectedNode)}
            disabled={!hasSelectedNode}
            activeClassName="border-amber-500/70 bg-amber-950/60 text-amber-200"
            title="Toggle Transitive Impact Blast Radius: see all indirect callers affected by this module"
            onClick={actions.actionToggleShowTransitive}
          >
            <span>{view.showTransitive ? 'Radius: Transitive' : 'Radius: Direct'}</span>
          </OverviewFilterButton>

          <OverviewFilterButton
            active={Boolean(view.hideUnconnected && hasSelectedNode)}
            disabled={!hasSelectedNode}
            activeClassName="border-white/60 bg-zinc-800 text-white"
            onClick={actions.actionToggleHideUnconnected}
          >
            {view.hideUnconnected ? (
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
          </OverviewFilterButton>

          <OverviewFilterButton active={false} disabled={!hasSelectedNode} onClick={actions.actionClearSelection}>
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </OverviewFilterButton>
        </div>
      </div>
    }
  >
    {children}
  </OverviewHeader>
);
