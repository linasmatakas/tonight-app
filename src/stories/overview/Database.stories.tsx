import React, { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Database, FolderGit2, KeyRound, Layers, Lock, Server, ShieldCheck, Table2, X } from 'lucide-react';
import dbLineage from 'virtual:db-lineage';
import { EndpointAuthPolicy } from '#storybook/overview/apiContractsTypes';
import { DbAccessMode } from '#storybook/overview/dbLineageTypes';
import { OverviewHeader } from '#storybook/overview/OverviewHeader';
import { OverviewAlertBanner, OverviewFilterButton } from '#storybook/overview/overviewUi';
import {
  AccessFilterMode,
  computeConnectedLineage,
  filterEndpointTables,
  LineageSelectionKind,
  matchesAccessFilter,
  type LineageSelection,
} from './database/databaseUiUtils';
import { TableSchemaInspector } from './database/TableSchemaInspector';

function getLineageCardClass(
  isSelected: boolean,
  isConnected: boolean,
  connectedClass: string,
  dimmedClass: string,
): string {
  if (isSelected) {
    return 'border-zinc-300 bg-zinc-800/80 ring-1 ring-zinc-300/30';
  }
  return isConnected ? connectedClass : dimmedClass;
}

function DatabaseLineageDashboard(): React.ReactElement {
  const { tables, repositories, endpoints, migrations, summary } = dbLineage;

  const [selection, setSelection] = useState<LineageSelection | undefined>(undefined);
  const [inspectedTableName, setInspectedTableName] = useState<string>(tables[0]?.name ?? '');
  const [accessFilter, setAccessFilter] = useState<AccessFilterMode>(AccessFilterMode.ALL);
  const [includeAuthMiddleware, setIncludeAuthMiddleware] = useState<boolean>(false);

  const connected = useMemo(
    () => computeConnectedLineage(dbLineage, selection, includeAuthMiddleware, accessFilter),
    [selection, includeAuthMiddleware, accessFilter],
  );

  const tableStats = useMemo(() => {
    const map = new Map<string, { readers: number; writers: number }>();
    for (const t of tables) {
      map.set(t.name, { readers: 0, writers: 0 });
    }
    for (const ep of endpoints) {
      const visible = filterEndpointTables(ep, includeAuthMiddleware, AccessFilterMode.ALL);
      for (const access of visible) {
        const entry = map.get(access.table);
        if (!entry) {
          continue;
        }
        if (access.modes.includes(DbAccessMode.READ)) {
          entry.readers += 1;
        }
        if (access.modes.includes(DbAccessMode.WRITE)) {
          entry.writers += 1;
        }
      }
    }
    return map;
  }, [tables, endpoints, includeAuthMiddleware]);

  const inspectedTable = useMemo(
    () => tables.find((t) => t.name === inspectedTableName) ?? tables[0],
    [tables, inspectedTableName],
  );

  const actionToggleSelection = (kind: LineageSelectionKind, id: string) => () => {
    if (kind === LineageSelectionKind.TABLE) {
      setInspectedTableName(id);
    }
    setSelection((prev) => (prev?.kind === kind && prev.id === id ? undefined : { kind, id }));
  };

  const actionSelectTableFromInspector = (tableName: string) => {
    setInspectedTableName(tableName);
    setSelection({ kind: LineageSelectionKind.TABLE, id: tableName });
  };

  const actionSetAccessFilter = (mode: AccessFilterMode) => () => {
    setAccessFilter(mode);
  };

  const actionToggleAuthMiddleware = () => {
    setIncludeAuthMiddleware((prev) => !prev);
  };

  const actionClearSelection = () => {
    setSelection(undefined);
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <OverviewHeader
        icon={<Database className="h-4 w-4 text-zinc-200 shrink-0" />}
        title="Database & API Lineage"
        centerContent={
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="rounded border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                R
              </span>
              <span>Read</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                W
              </span>
              <span>Write</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="rounded border border-violet-500/35 bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] text-violet-300">
                TX
              </span>
              <span>Atomic transaction</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded border border-dashed border-zinc-600 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                <Lock className="h-2.5 w-2.5" />
                auth
              </span>
              <span>Implicit auth lookup</span>
            </span>
          </div>
        }
        rightContent={
          <div className="flex flex-wrap items-center gap-1.5">
            <OverviewFilterButton
              active={accessFilter === AccessFilterMode.ALL}
              onClick={actionSetAccessFilter(AccessFilterMode.ALL)}
            >
              All Access
            </OverviewFilterButton>
            <OverviewFilterButton
              active={accessFilter === AccessFilterMode.READ}
              activeClassName="border-sky-500/60 bg-sky-500/15 text-sky-200"
              onClick={actionSetAccessFilter(AccessFilterMode.READ)}
            >
              Reads
            </OverviewFilterButton>
            <OverviewFilterButton
              active={accessFilter === AccessFilterMode.WRITE}
              activeClassName="border-amber-500/60 bg-amber-500/15 text-amber-200"
              onClick={actionSetAccessFilter(AccessFilterMode.WRITE)}
            >
              Writes
            </OverviewFilterButton>
            <OverviewFilterButton
              active={includeAuthMiddleware}
              activeClassName="border-zinc-500 bg-zinc-800 text-zinc-100"
              title="Include implicit session/user lookups executed by bindContractRoute auth middleware"
              onClick={actionToggleAuthMiddleware}
            >
              <ShieldCheck className="h-3 w-3" />
              Auth Middleware
            </OverviewFilterButton>
            {selection ? (
              <OverviewFilterButton
                active
                activeClassName="border-zinc-500 bg-zinc-800 text-zinc-100"
                onClick={actionClearSelection}
              >
                <X className="h-3 w-3" />
                Clear Trace
              </OverviewFilterButton>
            ) : undefined}
          </div>
        }
      />

      {summary.orphanTablesCount > 0 ? (
        <div className="px-5 pt-3">
          <OverviewAlertBanner title="Unreferenced Database Tables Detected">
            <p className="mt-0.5 text-rose-200/90">
              Tables defined in <code className="font-mono">server/db/schema.ts</code> with no repository queries:{' '}
              <code className="font-mono text-rose-100">{summary.orphanTables.join(', ')}</code>
            </p>
          </OverviewAlertBanner>
        </div>
      ) : undefined}

      <div className="grid min-h-0 flex-1 grid-cols-1 divide-y divide-zinc-800 overflow-hidden lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Column 1: DB Tables */}
        <div className="flex min-h-0 flex-col lg:col-span-3">
          <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/50 px-4 py-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
              <Table2 className="h-3.5 w-3.5 text-zinc-400" />
              <span>1. DB Tables ({tables.length})</span>
            </div>
            <span
              className={`font-mono text-[10px] tabular-nums ${
                summary.orphanTablesCount === 0 ? 'text-zinc-500' : 'font-semibold text-rose-400'
              }`}
            >
              {summary.migrationsCount} migrations · {summary.orphanTablesCount} orphan
            </span>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {tables.map((table) => {
              const isSelected = selection?.kind === LineageSelectionKind.TABLE && selection.id === table.name;
              const isConnected = !connected || connected.tables.has(table.name);
              const stats = tableStats.get(table.name) ?? { readers: 0, writers: 0 };
              const fkCount = table.columns.filter((c) => c.references !== undefined).length;
              const hasIdentity = table.columns.some((c) => c.isIdentity);

              const tableCardClass = getLineageCardClass(
                isSelected,
                isConnected,
                'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700',
                'border-zinc-900 bg-zinc-950/50 opacity-35 hover:opacity-75',
              );

              return (
                <button
                  key={table.name}
                  type="button"
                  onClick={actionToggleSelection(LineageSelectionKind.TABLE, table.name)}
                  className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-all ${tableCardClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-zinc-100">{table.name}</span>
                    <div className="flex items-center gap-1 font-mono text-[10px]">
                      <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-sky-300">
                        {stats.readers}R
                      </span>
                      <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-amber-300">
                        {stats.writers}W
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[10px] text-zinc-400">
                    <span>{table.columns.length} cols</span>
                    <span>·</span>
                    <span>{fkCount} FK</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Layers className="h-2.5 w-2.5 text-zinc-500" />
                      {table.indexes.length} idx
                    </span>
                    {hasIdentity ? (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 text-zinc-300">
                          <KeyRound className="h-2.5 w-2.5 text-zinc-500" />
                          ID
                        </span>
                      </>
                    ) : undefined}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 2: Repositories */}
        <div className="flex min-h-0 flex-col lg:col-span-4">
          <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/50 px-4 py-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
              <FolderGit2 className="h-3.5 w-3.5 text-zinc-400" />
              <span>2. Repositories ({repositories.length})</span>
            </div>
            <span className="font-mono text-[10px] text-zinc-500 tabular-nums">{summary.repoMethodsCount} methods</span>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
            {repositories.map((repo) => {
              const isSelected = selection?.kind === LineageSelectionKind.REPO && selection.id === repo.name;
              const isConnected = !connected || connected.repos.has(repo.name);

              const repoCardClass = getLineageCardClass(
                isSelected,
                isConnected,
                'border-zinc-800 bg-zinc-900/40',
                'border-zinc-900 bg-zinc-950/50 opacity-35',
              );

              return (
                <div key={repo.name} className={`rounded-xl border transition-all ${repoCardClass}`}>
                  <button
                    type="button"
                    onClick={actionToggleSelection(LineageSelectionKind.REPO, repo.name)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 border-b border-zinc-800/80 px-3 py-2 text-left hover:bg-zinc-900/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono text-xs font-semibold text-zinc-100">{repo.name}</div>
                      <div className="truncate font-mono text-[10px] text-zinc-500">{repo.filePath}</div>
                    </div>
                    <span className="shrink-0 rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                      {repo.methods.length} methods
                    </span>
                  </button>

                  <div className="divide-y divide-zinc-800/50 px-2 py-1">
                    {repo.methods.map((method) => {
                      const methodVisible = method.tables.some((t) => matchesAccessFilter(t.modes, accessFilter));
                      if (!methodVisible) {
                        return undefined;
                      }
                      const isMethodHighlighted = !connected || connected.repoMethods.has(method.id);

                      return (
                        <div
                          key={method.id}
                          className={`flex flex-wrap items-center justify-between gap-1.5 px-1.5 py-1.5 text-[11px] ${
                            isMethodHighlighted ? 'opacity-100' : 'opacity-30'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-mono text-zinc-200">
                            <span>{method.methodName}()</span>
                            {method.usesTransaction ? (
                              <span className="rounded border border-violet-500/35 bg-violet-500/15 px-1 py-0.2 text-[9px] font-semibold text-violet-300">
                                TX
                              </span>
                            ) : undefined}
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {method.tables.map((t) => (
                              <span
                                key={t.table}
                                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                                  t.modes.includes(DbAccessMode.WRITE)
                                    ? 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                                    : 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                                }`}
                              >
                                {t.table}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 3: API Endpoints */}
        <div className="flex min-h-0 flex-col lg:col-span-5">
          <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/50 px-4 py-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
              <Server className="h-3.5 w-3.5 text-zinc-400" />
              <span>3. API Endpoints ({endpoints.length})</span>
            </div>
            <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
              {summary.endpointsWithDirectDbCount} DB · {summary.endpointsCount - summary.endpointsWithDirectDbCount}{' '}
              non-DB
            </span>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {endpoints.map((ep) => {
              const visibleTables = filterEndpointTables(ep, includeAuthMiddleware, accessFilter);
              const isSelected = selection?.kind === LineageSelectionKind.ENDPOINT && selection.id === ep.id;
              const isConnected = !connected || connected.endpoints.has(ep.id);

              const endpointCardClass = getLineageCardClass(
                isSelected,
                isConnected,
                'border-zinc-800 bg-zinc-900/40 hover:border-zinc-700',
                'border-zinc-900 bg-zinc-950/50 opacity-30 hover:opacity-75',
              );

              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={actionToggleSelection(LineageSelectionKind.ENDPOINT, ep.id)}
                  className={`w-full cursor-pointer rounded-xl border p-2.5 text-left transition-all ${endpointCardClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-200">
                        {ep.method}
                      </span>
                      <span className="truncate font-mono text-xs text-zinc-100">{ep.path}</span>
                      {ep.authPolicy === EndpointAuthPolicy.REQUIRED ? (
                        <Lock className="h-3 w-3 shrink-0 text-zinc-500" />
                      ) : undefined}
                    </div>
                    <span className="font-mono text-[10px] text-zinc-500">{ep.domain}</span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {visibleTables.length > 0 ? (
                      visibleTables.map((t) => {
                        let tablePillClass = 'border-sky-500/30 bg-sky-500/10 text-sky-300';
                        if (t.viaAuth) {
                          tablePillClass = 'border-dashed border-zinc-600 bg-zinc-900 text-zinc-400';
                        } else if (t.modes.includes(DbAccessMode.WRITE)) {
                          tablePillClass = 'border-amber-500/35 bg-amber-500/10 text-amber-300';
                        }
                        return (
                          <span
                            key={t.table}
                            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] ${tablePillClass}`}
                          >
                            {t.viaAuth ? (
                              <Lock className="h-2.5 w-2.5 opacity-75" />
                            ) : (
                              <ArrowRight className="h-2.5 w-2.5 opacity-70" />
                            )}
                            <span>{t.table}</span>
                            <span className="text-[9px] uppercase opacity-75">
                              {t.modes.map((m) => (m === DbAccessMode.WRITE ? 'W' : 'R')).join('/')}
                            </span>
                            {t.viaTransaction ? (
                              <span className="rounded bg-violet-500/20 px-1 text-[9px] text-violet-300">TX</span>
                            ) : undefined}
                          </span>
                        );
                      })
                    ) : (
                      <span className="font-mono text-[10px] text-zinc-500">No direct DB queries</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <TableSchemaInspector
        table={inspectedTable}
        migrations={migrations}
        onSelectTable={actionSelectTableFromInspector}
      />
    </div>
  );
}

const meta: Meta<typeof DatabaseLineageDashboard> = {
  title: 'Overview/Database',
  component: DatabaseLineageDashboard,
  parameters: {
    controls: { disable: true },
    actions: { disable: true },
    interactions: { disable: true },
    a11y: { disable: true },
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof DatabaseLineageDashboard>;

export const DatabaseOverview: Story = {
  name: 'Database',
};
