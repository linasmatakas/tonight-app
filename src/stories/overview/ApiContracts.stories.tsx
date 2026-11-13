import React, { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Lock,
  Server,
  ShieldCheck,
  ShieldX,
  Unlock,
} from 'lucide-react';
import apiContracts from 'virtual:api-contracts';
import {
  ApiEndpointDomain,
  ContractAlignmentStatus,
  EndpointAuthPolicy,
  HttpMethod,
  ServerValidationMode,
  TypeModelKind,
  type ApiEndpointContractItem,
  type ExpandedTypeModel,
  type RequestSchemaRef,
  type TsPropertyField,
} from '#storybook/overview/apiContractsTypes';
import { OverviewHeader } from '#storybook/overview/OverviewHeader';

const DOMAIN_LABELS: Partial<Record<ApiEndpointDomain, string>> = {
  [ApiEndpointDomain.AUTH]: 'Auth & Sessions',
  [ApiEndpointDomain.ACTIVITIES]: 'Activities & Plans',
  [ApiEndpointDomain.PLACES]: 'Places & Geocoding',
  [ApiEndpointDomain.SUGGESTIONS]: 'AI Suggestions',
  [ApiEndpointDomain.NOTIFICATIONS]: 'Web Push & Reminders',
  [ApiEndpointDomain.SYSTEM]: 'System & Health',
};

function formatDomainLabel(domain: ApiEndpointDomain): string {
  return (
    DOMAIN_LABELS[domain] ??
    domain.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

const METHOD_TEXT_COLORS: Record<HttpMethod, string> = {
  [HttpMethod.GET]: 'text-emerald-400',
  [HttpMethod.POST]: 'text-sky-400',
  [HttpMethod.PUT]: 'text-amber-400',
  [HttpMethod.DELETE]: 'text-fuchsia-400',
  [HttpMethod.PATCH]: 'text-violet-400',
};

const STATUS_LABELS: Record<ContractAlignmentStatus, string> = {
  [ContractAlignmentStatus.MATCHED]: 'Matched',
  [ContractAlignmentStatus.SERVER_ONLY]: 'Server-only',
  [ContractAlignmentStatus.CLIENT_MISMATCH]: 'Client mismatch',
  [ContractAlignmentStatus.SCHEMA_DRIFT]: 'Schema drift',
};

const AUTH_LABELS: Record<EndpointAuthPolicy, string> = {
  [EndpointAuthPolicy.REQUIRED]: 'Auth required',
  [EndpointAuthPolicy.OPTIONAL]: 'Optional auth',
  [EndpointAuthPolicy.PUBLIC]: 'Public',
};

const AUTH_TEXT_COLORS: Record<EndpointAuthPolicy, string> = {
  [EndpointAuthPolicy.REQUIRED]: 'text-amber-300',
  [EndpointAuthPolicy.OPTIONAL]: 'text-zinc-300',
  [EndpointAuthPolicy.PUBLIC]: 'text-zinc-500',
};

const HTTP_STATUS_LABELS: Record<number, string> = {
  200: '200 OK',
  201: '201 Created',
  204: '204 No Content',
};

const ERROR_STATUS_META: Record<
  number,
  { label: string; description: string; payloadType: string }
> = {
  400: {
    label: 'Bad Request',
    description: 'Zod validation failure or domain rule violation',
    payloadType: '{ error: string; details?: ZodIssue[]; code?: string }',
  },
  401: {
    label: 'Unauthorized',
    description: 'Missing or invalid session token',
    payloadType: '{ error: string }',
  },
  403: {
    label: 'Forbidden',
    description: 'Insufficient permissions or unverified email',
    payloadType: '{ error: string; code?: string }',
  },
  404: {
    label: 'Not Found',
    description: 'Requested resource does not exist',
    payloadType: '{ error: string }',
  },
  429: {
    label: 'Too Many Requests',
    description: 'Rate limit or verification cooldown active',
    payloadType: '{ error: string; retryAfter?: number }',
  },
  500: {
    label: 'Internal Server Error',
    description: 'Upstream service or unexpected server failure',
    payloadType: '{ error: string }',
  },
};

function getModelElementId(modelName: string): string {
  return `api-contract-model-${modelName}`;
}

function formatRequestSchemasSummary(schemas: RequestSchemaRef[]): string {
  return schemas
    .map((s) => s.schemaName ?? `inline (${s.source})`)
    .join(' + ');
}

function getHttpStatusLabel(code: number): string {
  return HTTP_STATUS_LABELS[code] ?? String(code);
}

/**
 * Distributes sorted models across two independent vertical columns (`1-to-many`)
 * starting at the top of the Referenced Models section so direct interfaces/enums
 * always appear at the top while shorter cards pack alongside taller ones.
 */
function distributeModelsIntoColumns(models: ExpandedTypeModel[]): {
  leftModels: ExpandedTypeModel[];
  rightModels: ExpandedTypeModel[];
} {
  const leftModels: ExpandedTypeModel[] = [];
  const rightModels: ExpandedTypeModel[] = [];
  let leftWeight = 0;
  let rightWeight = 0;

  for (const model of models) {
    const cardWeight = 2.5 + model.fields.length;
    if (leftWeight <= rightWeight) {
      leftModels.push(model);
      leftWeight += cardWeight;
    } else {
      rightModels.push(model);
      rightWeight += cardWeight;
    }
  }

  return { leftModels, rightModels };
}

function TypeExpressionCell({
  tsType,
  knownModels,
  onJumpToModel,
}: {
  tsType: string;
  knownModels?: ReadonlyMap<string, TypeModelKind>;
  onJumpToModel?: (modelName: string) => void;
}): React.ReactElement {
  if (!knownModels || knownModels.size === 0 || !onJumpToModel) {
    return <span className="text-zinc-300">{tsType}</span>;
  }

  const parts = tsType.split(/([A-Za-z0-9_]+)/g);
  const actionJump = (targetModel: string) => () => {
    onJumpToModel(targetModel);
  };

  return (
    <span className="text-zinc-300">
      {parts.map((part, idx) => {
        const matchedKind = knownModels.get(part);
        if (!matchedKind) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        const isEnum = matchedKind === TypeModelKind.ENUM;
        return (
          <button
            key={idx}
            type="button"
            onClick={actionJump(part)}
            title={`Scroll to ${matchedKind} ${part}`}
            className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-xs font-semibold underline decoration-dotted underline-offset-2 transition-colors ${
              isEnum
                ? 'bg-amber-500/10 text-amber-300 decoration-amber-400/70 hover:bg-amber-500/20 hover:text-amber-200'
                : 'bg-violet-500/15 text-violet-200 decoration-violet-400/70 hover:bg-violet-500/25 hover:text-white'
            }`}
          >
            <span>{part}</span>
          </button>
        );
      })}
    </span>
  );
}

function TsFieldsTable({
  fields,
  emptyLabel,
  showSourceColumn,
  isEnumModel,
  knownModels,
  onJumpToModel,
}: {
  fields: TsPropertyField[];
  emptyLabel: string;
  showSourceColumn?: boolean;
  isEnumModel?: boolean;
  knownModels?: ReadonlyMap<string, TypeModelKind>;
  onJumpToModel?: (modelName: string) => void;
}): React.ReactElement {
  if (fields.length === 0) {
    return (
      <div className="px-4 py-5 font-mono text-xs text-zinc-500">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left font-mono text-xs">
        <thead>
          <tr className="border-b border-zinc-800/80 font-sans text-[11px] text-zinc-400">
            <th className="px-4 py-2 font-medium">
              {isEnumModel ? 'Enum Member' : 'Field'}
            </th>
            <th className="px-4 py-2 font-medium">
              {isEnumModel ? 'Literal Value' : 'TypeScript Type'}
            </th>
            {showSourceColumn ? (
              <th className="px-4 py-2 font-medium">Source</th>
            ) : undefined}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/50">
          {fields.map((f) => (
            <tr
              key={`${f.source ?? 'res'}-${f.name}`}
              className="hover:bg-zinc-900/50"
            >
              <td className="whitespace-nowrap px-4 py-2 text-zinc-100">
                <span>{f.name}</span>
                {isEnumModel ? undefined : f.optional ? (
                  <span className="text-zinc-500">?</span>
                ) : (
                  <span className="ml-0.5 text-zinc-400">*</span>
                )}
              </td>
              <td className="px-4 py-2">
                {isEnumModel ? (
                  <span className="text-amber-300/90">{f.tsType}</span>
                ) : (
                  <TypeExpressionCell
                    tsType={f.tsType}
                    knownModels={knownModels}
                    onJumpToModel={onJumpToModel}
                  />
                )}
              </td>
              {showSourceColumn ? (
                <td className="whitespace-nowrap px-4 py-2 text-zinc-400">
                  {f.source ? `req.${f.source}` : '—'}
                </td>
              ) : undefined}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ErrorsCard({
  errorStatusCodes,
}: {
  errorStatusCodes: number[];
}): React.ReactElement {
  return (
    <div className="overflow-hidden rounded-xl border border-orange-500/30 bg-zinc-900/40">
      <div className="flex items-center justify-between border-b border-orange-500/20 bg-orange-500/10 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ShieldX className="h-4 w-4 text-orange-400" />
          <h3 className="text-xs font-semibold tracking-wider text-orange-300 uppercase">
            Errors
          </h3>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-orange-300/90">
          {errorStatusCodes.length > 0 ? errorStatusCodes.join(', ') : 'None'}
        </span>
      </div>

      {errorStatusCodes.length === 0 ? (
        <div className="px-4 py-4 font-mono text-xs text-zinc-500">
          No error status codes declared for this route.
        </div>
      ) : (
        <div className="divide-y divide-zinc-800/50">
          {errorStatusCodes.map((code) => {
            const meta = ERROR_STATUS_META[code] ?? {
              label: 'HTTP Error',
              description: 'Error response returned by route',
              payloadType: '{ error: string }',
            };

            return (
              <div
                key={code}
                className="flex flex-col gap-1 px-4 py-2.5 text-xs hover:bg-zinc-900/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-orange-400 tabular-nums">
                      {code}
                    </span>
                    <span className="font-medium text-zinc-200">
                      {meta.label}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {meta.payloadType}
                  </span>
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

function TypeModelCard({
  model,
  isHighlighted,
  knownModels,
  onJumpToModel,
}: {
  model: ExpandedTypeModel;
  isHighlighted: boolean;
  knownModels: ReadonlyMap<string, TypeModelKind>;
  onJumpToModel: (modelName: string) => void;
}): React.ReactElement {
  const isEnum = model.kind === TypeModelKind.ENUM;
  return (
    <div
      id={getModelElementId(model.name)}
      className={`overflow-hidden rounded-xl border bg-zinc-900/40 transition-all ${
        isHighlighted
          ? isEnum
            ? 'border-amber-400 ring-2 ring-amber-400/40'
            : 'border-violet-400 ring-2 ring-violet-400/40'
          : isEnum
            ? 'border-amber-500/25'
            : 'border-violet-500/25'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b px-4 py-2.5 ${
          isEnum
            ? 'border-amber-500/20 bg-amber-500/5'
            : 'border-violet-500/20 bg-violet-500/5'
        }`}
      >
        <span
          className={`font-mono text-xs font-semibold ${
            isEnum ? 'text-amber-300' : 'text-violet-300'
          }`}
        >
          {isEnum ? `enum ${model.name}` : `interface ${model.name}`}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-zinc-400">
          {model.fields.length} {isEnum ? 'members' : 'fields'}
        </span>
      </div>
      <TsFieldsTable
        fields={model.fields}
        emptyLabel="No fields."
        isEnumModel={isEnum}
        knownModels={knownModels}
        onJumpToModel={onJumpToModel}
      />
    </div>
  );
}

function ApiContractsDashboard(): React.ReactElement {
  const { endpoints, summary } = apiContracts;

  const [selectedId, setSelectedId] = useState<string>(
    () =>
      endpoints.find((e) => e.clientCalls.length > 0)?.id ??
      endpoints[0]?.id ??
      ''
  );
  const [highlightedModel, setHighlightedModel] = useState<string | undefined>(
    undefined
  );

  const groupedByDomain = useMemo(() => {
    const groups = new Map<ApiEndpointDomain, ApiEndpointContractItem[]>();
    for (const ep of endpoints) {
      const list = groups.get(ep.domain) ?? [];
      list.push(ep);
      groups.set(ep.domain, list);
    }
    return Array.from(groups.entries());
  }, [endpoints]);

  const selectedEndpoint = useMemo(() => {
    return (
      endpoints.find((ep) => ep.id === selectedId) ??
      endpoints[0]
    );
  }, [endpoints, selectedId]);

  const knownModelsMap = useMemo(() => {
    const map = new Map<string, TypeModelKind>();
    for (const m of selectedEndpoint?.nestedModels ?? []) {
      map.set(m.name, m.kind);
    }
    return map;
  }, [selectedEndpoint]);

  const { leftModels, rightModels } = useMemo(
    () => distributeModelsIntoColumns(selectedEndpoint?.nestedModels ?? []),
    [selectedEndpoint]
  );

  const placeErrorsOnRight = useMemo(() => {
    const reqCount = selectedEndpoint?.server?.requestFields.length ?? 0;
    const resCount =
      selectedEndpoint?.server?.responses[0]?.fields.length ?? 0;
    return reqCount > resCount;
  }, [selectedEndpoint]);

  const actionSelectEndpoint = (endpointId: string) => () => {
    setSelectedId(endpointId);
    setHighlightedModel(undefined);
  };

  const actionJumpToModel = (modelName: string) => {
    setHighlightedModel(modelName);
    const el = document.getElementById(getModelElementId(modelName));
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const hasClientViolation =
    selectedEndpoint?.status === ContractAlignmentStatus.CLIENT_MISMATCH ||
    selectedEndpoint?.status === ContractAlignmentStatus.SCHEMA_DRIFT;

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      <OverviewHeader
        icon={<Server className="h-4 w-4 text-lime-400 shrink-0" />}
        title="API Contracts & Endpoint Alignment"
        metrics={[
          <span key="endpoints" className="text-zinc-300 whitespace-nowrap tabular-nums">
            {summary.totalEndpoints} endpoints
          </span>,
          <span
            key="matched"
            className="font-semibold text-indigo-400 whitespace-nowrap tabular-nums"
          >
            {summary.matchedCount} matched
          </span>,
          <span key="server-only" className="text-zinc-400 whitespace-nowrap tabular-nums">
            {summary.serverOnlyCount} server-only
          </span>,
          <span
            key="unmatched"
            className={`whitespace-nowrap tabular-nums ${
              summary.clientMismatchCount === 0
                ? 'text-zinc-400'
                : 'font-semibold text-rose-400'
            }`}
          >
            {summary.clientMismatchCount} unmatched client calls
          </span>,
          <span
            key="schema-drift"
            className={`whitespace-nowrap tabular-nums ${
              summary.schemaDriftCount === 0
                ? 'text-zinc-400'
                : 'font-semibold text-rose-400'
            }`}
          >
            {summary.schemaDriftCount} schema drift
          </span>,
        ]}
      />

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Left Pane: Endpoint Inventory */}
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
                      {formatDomainLabel(domain)}
                    </h2>
                    <span className="font-mono text-xs tabular-nums text-zinc-500">
                      {domainEndpoints.length}{' '}
                      {domainEndpoints.length === 1 ? 'route' : 'routes'}
                    </span>
                  </div>

                  <div className="space-y-0.5 px-3">
                    {domainEndpoints.map((endpoint) => {
                      const isSelected = selectedEndpoint?.id === endpoint.id;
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
                              {endpoint.status ===
                                ContractAlignmentStatus.MATCHED && (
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
                              <span className="text-rose-400">
                                Missing on server
                              </span>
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

        {/* Right Pane: 1-to-Many Independent 2-Column Inspector */}
        <div className="min-h-0 overflow-y-auto p-6 lg:col-span-7">
          {selectedEndpoint ? (
            <div className="mx-auto max-w-4xl space-y-6">
              {/* Endpoint Headline */}
              <div className="border-b border-zinc-800/80 pb-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-3">
                    <span
                      className={`font-mono text-base font-bold ${METHOD_TEXT_COLORS[selectedEndpoint.method]}`}
                    >
                      {selectedEndpoint.method}
                    </span>
                    <h2 className="font-mono text-lg font-semibold text-zinc-100">
                      {selectedEndpoint.path}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    {selectedEndpoint.server && (
                      <>
                        <span className="font-mono text-zinc-300">
                          {selectedEndpoint.server.filePath}
                          {selectedEndpoint.server.line
                            ? `:${selectedEndpoint.server.line}`
                            : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`flex items-center gap-1 ${AUTH_TEXT_COLORS[selectedEndpoint.server.authPolicy]}`}
                        >
                          {selectedEndpoint.server.authPolicy ===
                          EndpointAuthPolicy.REQUIRED ? (
                            <Lock className="h-3 w-3 text-amber-400" />
                          ) : (
                            <Unlock className="h-3 w-3 text-current" />
                          )}
                          <span>
                            {AUTH_LABELS[selectedEndpoint.server.authPolicy]}
                          </span>
                        </span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span
                      className={
                        selectedEndpoint.status ===
                        ContractAlignmentStatus.MATCHED
                          ? 'text-indigo-400'
                          : hasClientViolation
                            ? 'font-medium text-rose-400'
                            : 'text-zinc-400'
                      }
                    >
                      {STATUS_LABELS[selectedEndpoint.status]}
                    </span>
                  </div>
                </div>

                {selectedEndpoint.server?.description && (
                  <p className="mt-2 text-sm text-zinc-300">
                    {selectedEndpoint.server.description}
                  </p>
                )}

                {selectedEndpoint.status ===
                  ContractAlignmentStatus.CLIENT_MISMATCH && (
                  <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      <div>
                        <p className="font-medium text-rose-100">
                          Unmatched Client Endpoint Target
                        </p>
                        <p className="mt-0.5 text-rose-200/90">
                          Client service{' '}
                          <code className="font-mono text-rose-100">
                            {selectedEndpoint.clientCalls
                              .map((c) => c.serviceName)
                              .join(', ')}
                          </code>{' '}
                          calls{' '}
                          <code className="font-mono text-rose-100">
                            {selectedEndpoint.method} {selectedEndpoint.path}
                          </code>
                          , which is not registered in Express.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedEndpoint.status ===
                  ContractAlignmentStatus.SCHEMA_DRIFT && (
                  <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      <div>
                        <p className="font-medium text-rose-100">
                          Client / Server Schema Drift Detected
                        </p>
                        <ul className="mt-1 space-y-0.5 text-rose-200/90">
                          {selectedEndpoint.clientCalls
                            .filter((c) => c.hasSchemaDrift)
                            .map((c) => (
                              <li key={c.serviceName}>
                                <code className="font-mono text-rose-100">
                                  {c.serviceName}
                                </code>
                                : {c.schemaDriftReason}
                              </li>
                            ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 1: Payload (always left), Response (always right), Errors (flex into shorter column) */}
              {selectedEndpoint.server && (
                <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                  {/* Left Column: Payload + Errors (when Payload <= Response) */}
                  <div className="flex flex-col gap-4">
                    <div className="overflow-hidden rounded-xl border border-sky-500/30 bg-zinc-900/40">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/20 bg-sky-500/10 px-4 py-3">
                        <div className="flex items-center gap-2">
                          <ArrowUpRight className="h-4 w-4 text-sky-400" />
                          <h3 className="text-xs font-semibold tracking-wider text-sky-300 uppercase">
                            Payload
                          </h3>
                        </div>
                        {selectedEndpoint.server.validationMode ===
                        ServerValidationMode.ZOD_SCHEMA ? (
                          <span className="flex flex-wrap items-center gap-1 font-mono text-[11px] text-sky-300">
                            <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
                            <span>
                              {formatRequestSchemasSummary(
                                selectedEndpoint.server.requestSchemas
                              )}
                            </span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-400">
                            No parameters
                          </span>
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
                        errorStatusCodes={
                          selectedEndpoint.server.errorStatusCodes
                        }
                      />
                    )}
                  </div>

                  {/* Right Column: Response + Errors (when Payload > Response) */}
                  <div className="flex flex-col gap-4">
                    <div className="overflow-hidden rounded-xl border border-emerald-500/30 bg-zinc-900/40">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 bg-emerald-500/10 px-4 py-3">
                        <div className="flex items-center gap-2">
                          <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
                          <h3 className="text-xs font-semibold tracking-wider text-emerald-300 uppercase">
                            Response
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px]">
                          {selectedEndpoint.server.responseZodSchemaName ? (
                            <>
                              <span className="flex items-center gap-1 text-emerald-300">
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                                <span>
                                  {
                                    selectedEndpoint.server
                                      .responseZodSchemaName
                                  }
                                </span>
                              </span>
                              <span className="text-zinc-600">·</span>
                              <span className="font-semibold text-emerald-400 tabular-nums">
                                {selectedEndpoint.server.responses
                                  .map((r) => getHttpStatusLabel(r.statusCode))
                                  .join(' · ')}
                              </span>
                            </>
                          ) : (
                            <span className="text-zinc-400">
                              No schema declared
                            </span>
                          )}
                        </div>
                      </div>

                      <TsFieldsTable
                        fields={
                          selectedEndpoint.server.responses[0]?.fields ?? []
                        }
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
                        errorStatusCodes={
                          selectedEndpoint.server.errorStatusCodes
                        }
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Section 2: Referenced Server TypeScript Models (Direct at top, 1-to-Many 2-Column Stack) */}
              {selectedEndpoint.nestedModels.length > 0 && (
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Code2 className="h-4 w-4 text-violet-400" />
                      <h3 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                        Referenced Server TypeScript Models (
                        {selectedEndpoint.nestedModels.length})
                      </h3>
                    </div>
                    <span className="text-[11px] text-zinc-400">
                      Click any referenced type to scroll to its definition
                    </span>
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

              {/* Section 3: Client Service Consumer */}
              <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4">
                <h3 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                  Client Service Consumer ({selectedEndpoint.clientCalls.length}
                  )
                </h3>

                {selectedEndpoint.clientCalls.length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {selectedEndpoint.clientCalls.map((call) => (
                      <div
                        key={`${call.serviceName}-${call.line ?? 0}`}
                        className="flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="font-mono text-zinc-100">
                          <span className="font-semibold text-sky-300">
                            {call.serviceName}
                          </span>
                          <span>({call.requestTypeString ?? ''})</span>
                          <span className="ml-2 text-zinc-500">
                            {call.filePath}
                            {call.line ? `:${call.line}` : ''}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                          {call.responseTypeName && (
                            <span className="text-zinc-300">
                              → {call.responseTypeName}
                            </span>
                          )}
                          {call.hasSchemaDrift ? (
                            <span className="flex items-center gap-1 text-rose-400">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              <span>
                                {call.zodSchemaName ?? 'No client schema'} (drift)
                              </span>
                            </span>
                          ) : call.zodSchemaName ? (
                            <span className="flex items-center gap-1 text-emerald-400">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              <span>{call.zodSchemaName}</span>
                            </span>
                          ) : undefined}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-zinc-500">
                    Server-only endpoint. No client API wrapper calls this route.
                  </p>
                )}
              </div>
            </div>
          ) : undefined}
        </div>
      </div>
    </div>
  );
}

const meta: Meta<typeof ApiContractsDashboard> = {
  title: 'Overview/API Contracts',
  component: ApiContractsDashboard,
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
type Story = StoryObj<typeof ApiContractsDashboard>;

export const ApiContracts: Story = {
  name: 'API Contracts',
};
