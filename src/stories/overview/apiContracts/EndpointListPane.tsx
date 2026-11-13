import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  ApiEndpointDomain,
  ContractAlignmentStatus,
  ServerValidationMode,
  type ApiEndpointContractItem,
} from '#storybook/overview/apiContractsTypes';
import {
  AUTH_LABELS,
  AUTH_TEXT_COLORS,
  METHOD_TEXT_COLORS,
  STATUS_LABELS,
  formatDomainLabel,
  formatRequestSchemasSummary,
} from './apiContractsUiUtils';

export interface EndpointListPaneProps {
  groupedByDomain: Array<[ApiEndpointDomain, ApiEndpointContractItem[]]>;
  domainLabels?: Partial<Record<ApiEndpointDomain, string>>;
  selectedEndpointId?: string;
  actionSelectEndpoint: (endpointId: string) => () => void;
}

export const EndpointListPane: React.FC<EndpointListPaneProps> = ({
  groupedByDomain,
  domainLabels,
  selectedEndpointId,
  actionSelectEndpoint,
}) => (
  <div className="min-h-0 overflow-y-auto border-b border-zinc-800/80 lg:col-span-5 lg:border-r lg:border-b-0">
    {groupedByDomain.length === 0 ? (
      <div className="flex h-64 items-center justify-center px-6 text-center text-sm text-zinc-500">
        No API endpoints registered.
      </div>
    ) : (
      <div className="divide-y divide-zinc-900/80">
        {groupedByDomain.map(([domain, domainEndpoints]) => (
          <section key={domain} className="py-3">
            <div className="flex items-center justify-between px-5 pb-2">
              <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                {formatDomainLabel(domain, domainLabels)}
              </h2>
              <span className="font-mono text-xs tabular-nums text-zinc-500">
                {domainEndpoints.length}{' '}
                {domainEndpoints.length === 1 ? 'route' : 'routes'}
              </span>
            </div>

            <div className="space-y-0.5 px-3">
              {domainEndpoints.map((endpoint) => {
                const isSelected = selectedEndpointId === endpoint.id;
                const server = endpoint.server;
                const primaryClient = endpoint.clientCalls[0];
                const reqSchemaSummary = server
                  ? formatRequestSchemasSummary(server.requestSchemas)
                  : '';

                return (
                  <button
                    key={endpoint.id}
                    type="button"
                    onClick={actionSelectEndpoint(endpoint.id)}
                    className={`flex w-full flex-col gap-1 rounded-lg px-3 py-2 text-left transition-colors ${
                      isSelected
                        ? 'bg-zinc-900 ring-1 ring-violet-500/50'
                        : 'hover:bg-zinc-900/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`w-12 shrink-0 font-mono text-xs font-bold ${METHOD_TEXT_COLORS[endpoint.method]}`}
                        >
                          {endpoint.method}
                        </span>
                        <span className="truncate font-mono text-xs font-medium text-zinc-100">
                          {endpoint.path}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 text-[11px]">
                        {endpoint.status === ContractAlignmentStatus.MATCHED && (
                          <span className="flex items-center gap-1 text-indigo-400">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>{STATUS_LABELS[endpoint.status]}</span>
                          </span>
                        )}
                        {(endpoint.status ===
                          ContractAlignmentStatus.CLIENT_MISMATCH ||
                          endpoint.status ===
                            ContractAlignmentStatus.SCHEMA_DRIFT) && (
                          <span className="flex items-center gap-1 font-medium text-rose-400">
                            <AlertTriangle className="h-3 w-3" />
                            <span>{STATUS_LABELS[endpoint.status]}</span>
                          </span>
                        )}
                        {endpoint.status ===
                          ContractAlignmentStatus.SERVER_ONLY && (
                          <span className="text-zinc-500">
                            {STATUS_LABELS[endpoint.status]}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pl-14 text-[11px] text-zinc-400">
                      {server ? (
                        <>
                          <span className={AUTH_TEXT_COLORS[server.authPolicy]}>
                            {AUTH_LABELS[server.authPolicy]}
                          </span>
                          <span aria-hidden="true">·</span>
                          {server.validationMode ===
                          ServerValidationMode.ZOD_SCHEMA ? (
                            <span className="text-sky-400">
                              Payload ({reqSchemaSummary})
                            </span>
                          ) : server.responseZodSchemaName ? (
                            <span className="text-emerald-400">
                              Response ({server.responseZodSchemaName})
                            </span>
                          ) : (
                            <span className="text-zinc-500">
                              No request input
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-rose-400">Missing on server</span>
                      )}

                      {primaryClient && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-zinc-300">
                            {primaryClient.serviceName}()
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    )}
  </div>
);
