import { z } from 'zod';
import { ContractDomain, createContractGroup } from './contractDsl';

export const getHealthResponseSchema = z.object({
  status: z.string(),
  timestamp: z.string(),
});

export const systemContracts = createContractGroup(ContractDomain.SYSTEM, '/api', (r) => ({
  getHealth: r.get('/health', 'Server health & liveness check', {
    response: getHealthResponseSchema,
  }),
}));
