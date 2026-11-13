import { activitiesContracts } from '#shared/schemas/activities';
import { authContracts } from '#shared/schemas/auth';
import { inferContractErrorCodes } from '#shared/schemas/contractDsl';
import * as ValidationSchemas from '#shared/schemas/index';
import { notificationsContracts } from '#shared/schemas/notifications';
import { placesContracts } from '#shared/schemas/places';
import { suggestionsContracts } from '#shared/schemas/suggestions';
import { systemContracts } from '#shared/schemas/system';
import {
  ApiEndpointDomain,
  ContractAlignmentStatus,
  EndpointAuthPolicy,
  HttpMethod,
} from '#storybook/overview/apiContractsTypes';
import { resolveSharedEnum } from '#storybook/helpers/enumRegistry';
import type { ApiContractsExtractorConfig } from './dependencyGraph/types';

/**
 * Project-specific configuration for the API Contracts Storybook extractor and UI.
 * Keep all repo paths, schema barrels, and domain/error metadata here so the extractor and UI stay generic.
 */
export const API_CONTRACTS_CONFIG: ApiContractsExtractorConfig<
  ApiEndpointDomain,
  HttpMethod,
  ContractAlignmentStatus,
  EndpointAuthPolicy
> = {
  contracts: {
    system: systemContracts,
    auth: authContracts,
    activities: activitiesContracts,
    places: placesContracts,
    suggestions: suggestionsContracts,
    notifications: notificationsContracts,
  },
  contractGroupSuffix: 'Contracts',
  schemas: ValidationSchemas,
  resolveEnum: resolveSharedEnum,
  serverRoutesDir: 'server/routes',
  serverRouteBinder: 'bindContractRoute',
  clientApiDir: 'src/services/api',
  clientApiCaller: 'api.call',
  ignoredClientParams: ['cancelGroup'],
  inferErrorCodes: inferContractErrorCodes,
  classifyFallbackDomain: (routePath) => {
    const segment = routePath.split('/')[2];
    if (segment && Object.values(ApiEndpointDomain).includes(segment as ApiEndpointDomain)) {
      return segment as ApiEndpointDomain;
    }
    return ApiEndpointDomain.SYSTEM;
  },
  domainLabels: {
    [ApiEndpointDomain.AUTH]: 'Auth & Sessions',
    [ApiEndpointDomain.ACTIVITIES]: 'Activities & Plans',
    [ApiEndpointDomain.PLACES]: 'Places & Geocoding',
    [ApiEndpointDomain.SUGGESTIONS]: 'AI Suggestions',
    [ApiEndpointDomain.NOTIFICATIONS]: 'Web Push & Reminders',
    [ApiEndpointDomain.SYSTEM]: 'System & Health',
  },
  errorStatusMeta: {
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
