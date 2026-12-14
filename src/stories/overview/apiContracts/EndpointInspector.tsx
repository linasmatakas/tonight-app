import React from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Code2,
  Database,
  Lock,
  ShieldCheck,
  ShieldX,
  Unlock,
} from 'lucide-react';
import {
  ContractAlignmentStatus,
  EndpointAuthPolicy,
  ServerValidationMode,
  TypeModelKind,
  type ApiEndpointContractItem,
  type ErrorStatusMetaItem,
  type ExpandedTypeModel,
} from '#storybook/overview/apiContractsTypes';
import { DbAccessMode, type DbEndpointLineage } from '#storybook/overview/dbLineageTypes';
import { OverviewAlertBanner } from '#storybook/overview/overviewUi';
import {
  AUTH_LABELS,
  AUTH_TEXT_COLORS,
  METHOD_TEXT_COLORS,
  STATUS_LABELS,
  formatRequestSchemasSummary,
  getHttpStatusLabel,
} from './apiContractsUiUtils';
import { TsFieldsTable, TypeModelCard } from './TsFieldsTable';

function ErrorsCard({
  errorStatusCodes,
  errorStatusMeta,
}: {
  errorStatusCodes: number[];
  errorStatusMeta?: Record<number, ErrorStatusMetaItem>;
}): React.ReactElement {
  return (
    <div className="overflow-hidden rounded-xl border border-orange-500/30 bg-zinc-900/40">
      <div className="flex items-center justify-between border-b border-orange-500/20 bg-orange-500/10 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ShieldX className="h-4 w-4 text-orange-400" />
          <h3 className="text-xs font-semibold tracking-wider text-orange-300 uppercase">Errors</h3>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-orange-300/90">
          {errorStatusCodes.length > 0 ? errorStatusCodes.join(', ') : 'None'}
        </span>
      </div>

      {errorStatusCodes.length === 0 ? (
        <div className="px-4 py-4 font-mono text-xs text-zinc-500">No error status codes declared for this route.</div>
      ) : (
        <div className="divide-y divide-zinc-800/50">
          {errorStatusCodes.map((code) => {
            const meta = errorStatusMeta?.[code] ?? {
              label: 'HTTP Error',
              description: 'Error response returned by route',
              payloadType: '{ error: string }',
            };

            return (
              <div key={code} className="flex flex-col gap-1 px-4 py-2.5 text-xs hover:bg-zinc-900/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-orange-400 tabular-nums">{code}</span>
                    <span className="font-medium text-zinc-200">{meta.label}</span>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400">{meta.payloadType}</span>
                </div>
                <p className="text-[11px] text-zinc-400">{meta.description}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function getEndpointStatusClass(status: ContractAlignmentStatus, hasClientViolation: boolean): string {
  if (status === ContractAlignmentStatus.MATCHED) {
    return 'text-indigo-400';
  }
  return hasClientViolation ? 'font-medium text-rose-400' : 'text-zinc-400';
}

export interface EndpointInspectorProps {
  selectedEndpoint: ApiEndpointContractItem | undefined;
  dbLineage?: DbEndpointLineage;
  highlightedModel: string | undefined;
  knownModelsMap: ReadonlyMap<string, TypeModelKind>;
  leftModels: ExpandedTypeModel[];
  rightModels: ExpandedTypeModel[];
  placeErrorsOnRight: boolean;
  errorStatusMeta?: Record<number, ErrorStatusMetaItem>;
  actionJumpToModel: (modelName: string) => void;
}

export const EndpointInspector: React.FC<EndpointInspectorProps> = ({
  selectedEndpoint,
  dbLineage,
  highlightedModel,
  knownModelsMap,
  leftModels,
  rightModels,
  placeErrorsOnRight,
  errorStatusMeta,
  actionJumpToModel,
}) => {
  if (!selectedEndpoint) {
    return <div className="min-h-0 overflow-y-auto p-6 lg:col-span-7" />;
  }

  const hasClientViolation =
    selectedEndpoint.status === ContractAlignmentStatus.CLIENT_MISMATCH ||
    selectedEndpoint.status === ContractAlignmentStatus.SCHEMA_DRIFT;

  return (
    <div className="min-h-0 overflow-y-auto p-6 lg:col-span-7">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="border-b border-zinc-800/80 pb-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <span className={`font-mono text-base font-bold ${METHOD_TEXT_COLORS[selectedEndpoint.method]}`}>
                {selectedEndpoint.method}
              </span>
              <h2 className="font-mono text-lg font-semibold text-zinc-100">{selectedEndpoint.path}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              {selectedEndpoint.server && (
                <>
                  <span className="font-mono text-zinc-300">
                    {selectedEndpoint.server.filePath}
                    {selectedEndpoint.server.line ? `:${selectedEndpoint.server.line}` : ''}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={`flex items-center gap-1 ${AUTH_TEXT_COLORS[selectedEndpoint.server.authPolicy]}`}>
                    {selectedEndpoint.server.authPolicy === EndpointAuthPolicy.REQUIRED ? (
                      <Lock className="h-3 w-3 text-amber-400" />
                    ) : (
                      <Unlock className="h-3 w-3 text-current" />
                    )}
                    <span>{AUTH_LABELS[selectedEndpoint.server.authPolicy]}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className={getEndpointStatusClass(selectedEndpoint.status, hasClientViolation)}>
                {STATUS_LABELS[selectedEndpoint.status]}
              </span>
            </div>
          </div>

          {selectedEndpoint.server?.description && (
            <p className="mt-2 text-sm text-zinc-300">{selectedEndpoint.server.description}</p>
          )}

          {dbLineage && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold tracking-wider text-zinc-400 uppercase">
                <Database className="h-3.5 w-3.5 text-zinc-400" />
                <span>DB Tables:</span>
              </span>
              {dbLineage.tables.filter((t) => !t.viaAuth).length > 0 ? (
                dbLineage.tables
                  .filter((t) => !t.viaAuth)
                  .map((t) => (
                    <span
                      key={t.table}
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                        t.modes.includes(DbAccessMode.WRITE)
                          ? 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                          : 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                      }`}
                    >
                      <span>{t.table}</span>
                      <span className="text-[9px] uppercase opacity-75">
                        {t.modes.map((m) => (m === DbAccessMode.WRITE ? 'W' : 'R')).join('/')}
                      </span>
                      {t.viaTransaction ? <span className="text-[9px] text-violet-300">TX</span> : undefined}
                    </span>
                  ))
              ) : (
                <span className="font-mono text-[11px] text-zinc-500">No direct DB queries</span>
              )}
              {dbLineage.repoCalls.filter((c) => !c.viaAuth).length > 0 ? (
                <span className="ml-1 font-mono text-[10px] text-zinc-500">
                  via{' '}
                  {dbLineage.repoCalls
                    .filter((c) => !c.viaAuth)
                    .map((c) => c.methodId)
                    .join(', ')}
                </span>
              ) : undefined}
            </div>
          )}

          {selectedEndpoint.status === ContractAlignmentStatus.CLIENT_MISMATCH && (
            <OverviewAlertBanner className="mt-3 p-3" title="Unmatched Client Endpoint Target">
              <p className="mt-0.5 text-rose-200/90">
                Client service{' '}
                <code className="font-mono text-rose-100">
                  {selectedEndpoint.clientCalls.map((c) => c.serviceName).join(', ')}
                </code>{' '}
                calls{' '}
                <code className="font-mono text-rose-100">
                  {selectedEndpoint.method} {selectedEndpoint.path}
                </code>
                , which is not registered in Express.
              </p>
            </OverviewAlertBanner>
          )}

          {selectedEndpoint.status === ContractAlignmentStatus.SCHEMA_DRIFT && (
            <OverviewAlertBanner className="mt-3 p-3" title="Client / Server Schema Drift Detected">
              <ul className="mt-1 space-y-0.5 text-rose-200/90">
                {selectedEndpoint.clientCalls
                  .filter((c) => c.hasSchemaDrift)
                  .map((c) => (
                    <li key={c.serviceName}>
                      <code className="font-mono text-rose-100">{c.serviceName}</code>: {c.schemaDriftReason}
                    </li>
                  ))}
              </ul>
            </OverviewAlertBanner>
          )}
        </div>

        {selectedEndpoint.server && (
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
            <div className="flex flex-col gap-4">
              <div className="overflow-hidden rounded-xl border border-sky-500/30 bg-zinc-900/40">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/20 bg-sky-500/10 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <ArrowUpRight className="h-4 w-4 text-sky-400" />
                    <h3 className="text-xs font-semibold tracking-wider text-sky-300 uppercase">Payload</h3>
                  </div>
                  {selectedEndpoint.server.validationMode === ServerValidationMode.ZOD_SCHEMA ? (
                    <span className="flex flex-wrap items-center gap-1 font-mono text-[11px] text-sky-300">
                      <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
                      <span>{formatRequestSchemasSummary(selectedEndpoint.server.requestSchemas)}</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-zinc-400">No parameters</span>
                  )}
                </div>

                <TsFieldsTable
                  fields={selectedEndpoint.server.requestFields}
                  emptyLabel="No req.params, req.query, or req.body fields required."
                  showSourceColumn
                  knownModels={knownModelsMap}
                  onJumpToModel={actionJumpToModel}
                />
              </div>

              {!placeErrorsOnRight && (
                <ErrorsCard
                  errorStatusCodes={selectedEndpoint.server.errorStatusCodes}
                  errorStatusMeta={errorStatusMeta}
                />
              )}
            </div>

            <div className="flex flex-col gap-4">
              <div className="overflow-hidden rounded-xl border border-emerald-500/30 bg-zinc-900/40">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 bg-emerald-500/10 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-xs font-semibold tracking-wider text-emerald-300 uppercase">Response</h3>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    {selectedEndpoint.server.responseZodSchemaName ? (
                      <>
                        <span className="flex items-center gap-1 text-emerald-300">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                          <span>{selectedEndpoint.server.responseZodSchemaName}</span>
                        </span>
                        <span className="text-zinc-600">·</span>
                        <span className="font-semibold text-emerald-400 tabular-nums">
                          {selectedEndpoint.server.responses.map((r) => getHttpStatusLabel(r.statusCode)).join(' · ')}
                        </span>
                      </>
                    ) : (
                      <span className="text-zinc-400">No schema declared</span>
                    )}
                  </div>
                </div>

                <TsFieldsTable
                  fields={selectedEndpoint.server.responses[0]?.fields ?? []}
                  emptyLabel={
                    selectedEndpoint.server.responseZodSchemaName
                      ? 'Empty JSON response object {}.'
                      : 'No response schema declared for this route.'
                  }
                  knownModels={knownModelsMap}
                  onJumpToModel={actionJumpToModel}
                />
              </div>

              {placeErrorsOnRight && (
                <ErrorsCard
                  errorStatusCodes={selectedEndpoint.server.errorStatusCodes}
                  errorStatusMeta={errorStatusMeta}
                />
              )}
            </div>
          </div>
        )}

        {selectedEndpoint.nestedModels.length > 0 && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-violet-400" />
                <h3 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                  Referenced Server TypeScript Models ({selectedEndpoint.nestedModels.length})
                </h3>
              </div>
              <span className="text-[11px] text-zinc-400">Click any referenced type to scroll to its definition</span>
            </div>

            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
              <div className="flex flex-col gap-4">
                {leftModels.map((model) => (
                  <TypeModelCard
                    key={model.name}
                    model={model}
                    isHighlighted={highlightedModel === model.name}
                    knownModels={knownModelsMap}
                    onJumpToModel={actionJumpToModel}
                  />
                ))}
              </div>
              <div className="flex flex-col gap-4">
                {rightModels.map((model) => (
                  <TypeModelCard
                    key={model.name}
                    model={model}
                    isHighlighted={highlightedModel === model.name}
                    knownModels={knownModelsMap}
                    onJumpToModel={actionJumpToModel}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4">
          <h3 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            Client Service Consumer ({selectedEndpoint.clientCalls.length})
          </h3>

          {selectedEndpoint.clientCalls.length > 0 ? (
            <div className="mt-3 space-y-3">
              {selectedEndpoint.clientCalls.map((call) => (
                <div
                  key={`${call.serviceName}-${call.line ?? 0}`}
                  className="flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="font-mono text-zinc-100">
                    <span className="font-semibold text-sky-300">{call.serviceName}</span>
                    <span>({call.requestTypeString ?? ''})</span>
                    <span className="ml-2 text-zinc-500">
                      {call.filePath}
                      {call.line ? `:${call.line}` : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    {call.responseTypeName && <span className="text-zinc-300">→ {call.responseTypeName}</span>}
                    {call.hasSchemaDrift && (
                      <span className="flex items-center gap-1 text-rose-400">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>{call.zodSchemaName ?? 'No client schema'} (drift)</span>
                      </span>
                    )}
                    {!call.hasSchemaDrift && call.zodSchemaName && (
                      <span className="flex items-center gap-1 text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>{call.zodSchemaName}</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-zinc-500">Server-only endpoint. No client API wrapper calls this route.</p>
          )}
        </div>
      </div>
    </div>
  );
};
