import { Router } from 'express';
import { HealthStatus, systemContracts } from '#shared/schemas/system';
import { getStorageMode, pingDatabase } from '../db';
import { bindContractRoute } from '../middleware/contractMiddleware';

export const systemRouter = Router();

bindContractRoute(systemRouter, systemContracts.getHealth, async (_req, res) => {
  const storageMode = getStorageMode();
  const storageOk = await pingDatabase();
  const status = storageOk ? HealthStatus.OK : HealthStatus.DEGRADED;

  res.status(storageOk ? 200 : 503).json({
    status,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    storage: {
      mode: storageMode,
      ok: storageOk,
    },
  });
});
