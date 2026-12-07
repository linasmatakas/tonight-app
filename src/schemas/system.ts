import { z } from 'zod';
import { ContractDomain, createContractGroup } from './contractDsl';

export enum HealthStatus {
  OK = 'ok',
  DEGRADED = 'degraded',
}

export enum StorageMode {
  JSON = 'json',
  POSTGRES = 'postgres',
}

export const getHealthResponseSchema = z.object({
  status: z.nativeEnum(HealthStatus),
  timestamp: z.string(),
  uptimeSeconds: z.number().int().min(0),
  storage: z.object({
    mode: z.nativeEnum(StorageMode),
    ok: z.boolean(),
  }),
});

export const systemContracts = createContractGroup(ContractDomain.SYSTEM, '/api', (r) => ({
  getHealth: r.get('/health', 'Server health, uptime, and storage liveness check', {
    response: getHealthResponseSchema,
  }),
}));
