export {
  ContractHttpMethod as HttpMethod,
  ContractAuthLevel as EndpointAuthPolicy,
  ContractDomain as ApiEndpointDomain,
} from '#shared/schemas/contractDsl';

import {
  ContractHttpMethod,
  ContractAuthLevel,
  ContractDomain,
} from '#shared/schemas/contractDsl';

export enum ContractAlignmentStatus {
  MATCHED = 'matched',
  SERVER_ONLY = 'server-only',
  CLIENT_MISMATCH = 'client-mismatch',
  SCHEMA_DRIFT = 'schema-drift',
}

export enum ServerValidationMode {
  ZOD_SCHEMA = 'zod-schema',
  NO_INPUT = 'no-input',
}

export enum RequestFieldSource {
  PARAMS = 'params',
  QUERY = 'query',
  BODY = 'body',
}

export interface RequestSchemaRef {
  source: RequestFieldSource;
  schemaName?: string;
  isInline?: boolean;
}

export interface TsPropertyField {
  name: string;
  tsType: string;
  optional: boolean;
  source?: RequestFieldSource;
}

export enum TypeModelKind {
  INTERFACE = 'interface',
  ENUM = 'enum',
}

export enum TypeModelRelationTier {
  DIRECT_INTERFACE = 1,
  SECONDARY_INTERFACE = 2,
  DIRECT_ENUM = 3,
  SECONDARY_ENUM = 4,
}

export interface ExpandedTypeModel {
  name: string;
  kind: TypeModelKind;
  isDirect: boolean;
  tier: TypeModelRelationTier;
  fields: TsPropertyField[];
}

export interface ServerResponseContract {
  statusCode: number;
  fields: TsPropertyField[];
}

export interface ServerRouteContract {
  filePath: string;
  line?: number;
  description?: string;
  authPolicy: ContractAuthLevel;
  validationMode: ServerValidationMode;
  requestSchemas: RequestSchemaRef[];
  responseZodSchemaName?: string;
  requestFields: TsPropertyField[];
  responses: ServerResponseContract[];
  errorStatusCodes: number[];
}

export interface ClientApiCallInfo {
  serviceName: string;
  filePath: string;
  line?: number;
  method: ContractHttpMethod;
  path: string;
  requestTypeString?: string;
  responseTypeName?: string;
  zodSchemaName?: string;
  hasSchemaDrift?: boolean;
  schemaDriftReason?: string;
}

export interface ApiEndpointContractItem {
  id: string;
  method: ContractHttpMethod;
  path: string;
  domain: ContractDomain;
  status: ContractAlignmentStatus;
  server?: ServerRouteContract;
  clientCalls: ClientApiCallInfo[];
  nestedModels: ExpandedTypeModel[];
}

export interface ErrorStatusMetaItem {
  label: string;
  description: string;
  payloadType: string;
}

export interface ApiContractsMeta {
  domainLabels: Partial<Record<ContractDomain, string>>;
  errorStatusMeta: Record<number, ErrorStatusMetaItem>;
}

export interface ApiContractsSummary {
  totalEndpoints: number;
  matchedCount: number;
  serverOnlyCount: number;
  clientMismatchCount: number;
  schemaDriftCount: number;
  authProtectedCount: number;
}

export interface ApiContractsPayload {
  endpoints: ApiEndpointContractItem[];
  summary: ApiContractsSummary;
  meta?: ApiContractsMeta;
}
