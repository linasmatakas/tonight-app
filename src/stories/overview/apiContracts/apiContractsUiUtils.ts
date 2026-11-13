import {
  ApiEndpointDomain,
  ContractAlignmentStatus,
  EndpointAuthPolicy,
  HttpMethod,
  type ExpandedTypeModel,
  type RequestSchemaRef,
} from '#storybook/overview/apiContractsTypes';

export const METHOD_TEXT_COLORS: Record<HttpMethod, string> = {
  [HttpMethod.GET]: 'text-emerald-400',
  [HttpMethod.POST]: 'text-sky-400',
  [HttpMethod.PUT]: 'text-amber-400',
  [HttpMethod.DELETE]: 'text-fuchsia-400',
  [HttpMethod.PATCH]: 'text-violet-400',
};

export const STATUS_LABELS: Record<ContractAlignmentStatus, string> = {
  [ContractAlignmentStatus.MATCHED]: 'Matched',
  [ContractAlignmentStatus.SERVER_ONLY]: 'Server-only',
  [ContractAlignmentStatus.CLIENT_MISMATCH]: 'Client mismatch',
  [ContractAlignmentStatus.SCHEMA_DRIFT]: 'Schema drift',
};

export const AUTH_LABELS: Record<EndpointAuthPolicy, string> = {
  [EndpointAuthPolicy.REQUIRED]: 'Auth required',
  [EndpointAuthPolicy.OPTIONAL]: 'Optional auth',
  [EndpointAuthPolicy.PUBLIC]: 'Public',
};

export const AUTH_TEXT_COLORS: Record<EndpointAuthPolicy, string> = {
  [EndpointAuthPolicy.REQUIRED]: 'text-amber-300',
  [EndpointAuthPolicy.OPTIONAL]: 'text-zinc-300',
  [EndpointAuthPolicy.PUBLIC]: 'text-zinc-500',
};

const HTTP_STATUS_LABELS: Record<number, string> = {
  200: '200 OK',
  201: '201 Created',
  204: '204 No Content',
};

export function formatDomainLabel(
  domain: ApiEndpointDomain,
  domainLabels?: Partial<Record<ApiEndpointDomain, string>>
): string {
  return (
    domainLabels?.[domain] ??
    domain.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export function getModelElementId(modelName: string): string {
  return `api-contract-model-${modelName}`;
}

export function formatRequestSchemasSummary(
  schemas: RequestSchemaRef[]
): string {
  return schemas
    .map((s) => s.schemaName ?? `inline (${s.source})`)
    .join(' + ');
}

export function getHttpStatusLabel(code: number): string {
  return HTTP_STATUS_LABELS[code] ?? String(code);
}

export function distributeModelsIntoColumns(models: ExpandedTypeModel[]): {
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
