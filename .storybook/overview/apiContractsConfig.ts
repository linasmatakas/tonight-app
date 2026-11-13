import { activitiesContracts } from '#shared/schemas/activities';
import { authContracts } from '#shared/schemas/auth';
import type { AnyApiEndpointContract } from '#shared/schemas/contractDsl';
import * as ValidationSchemas from '#shared/schemas/index';
import { notificationsContracts } from '#shared/schemas/notifications';
import { placesContracts } from '#shared/schemas/places';
import { suggestionsContracts } from '#shared/schemas/suggestions';
import { systemContracts } from '#shared/schemas/system';
import {
  ApiEndpointDomain,
  ContractAlignmentStatus,
  HttpMethod,
} from '#storybook/overview/apiContractsTypes';
import { resolveSharedEnum } from '#storybook/helpers/enumRegistry';
import type { SharedEnumResolver } from './dependencyGraph/jsonSchemaFieldExtractor';

export const API_CONTRACTS = {
  system: systemContracts,
  auth: authContracts,
  activities: activitiesContracts,
  places: placesContracts,
  suggestions: suggestionsContracts,
  notifications: notificationsContracts,
} as const;

export interface ApiContractsExtractorConfig {
  contracts: Record<string, Record<string, AnyApiEndpointContract | string>>;
  schemas: Record<string, unknown>;
  resolveEnum: SharedEnumResolver;
  serverRoutesDir: string;
  serverRouteBinder: string;
  clientApiDir: string;
  clientApiCaller: string;
  classifyFallbackDomain: (routePath: string) => ApiEndpointDomain;
  sortOrder: {
    statuses: Record<ContractAlignmentStatus, number>;
    methods: Record<HttpMethod, number>;
  };
}

/**
 * Project-specific configuration for the API Contracts Storybook extractor.
 * Keep all repo paths, schema barrels, and domain metadata here so the extractor engine stays generic.
 */
export const API_CONTRACTS_CONFIG: ApiContractsExtractorConfig = {
  contracts: API_CONTRACTS as Record<string, Record<string, AnyApiEndpointContract | string>>,
  schemas: ValidationSchemas,
  resolveEnum: resolveSharedEnum,
  serverRoutesDir: 'server/routes',
  serverRouteBinder: 'bindContractRoute',
  clientApiDir: 'src/services/api',
  clientApiCaller: 'api.call',
  classifyFallbackDomain: (routePath) => {
    const segment = routePath.split('/')[2];
    if (segment && Object.values(ApiEndpointDomain).includes(segment as ApiEndpointDomain)) {
      return segment as ApiEndpointDomain;
    }
    return ApiEndpointDomain.SYSTEM;
  },
  sortOrder: {
    statuses: {
      [ContractAlignmentStatus.CLIENT_MISMATCH]: 1,
      [ContractAlignmentStatus.SCHEMA_DRIFT]: 2,
      [ContractAlignmentStatus.MATCHED]: 3,
      [ContractAlignmentStatus.SERVER_ONLY]: 4,
    },
    methods: {
      [HttpMethod.GET]: 1,
      [HttpMethod.POST]: 2,
      [HttpMethod.PUT]: 3,
      [HttpMethod.PATCH]: 4,
      [HttpMethod.DELETE]: 5,
    },
  },
};
