import { Router } from 'express';
import { HealthStatus, StorageMode, systemContracts } from '#shared/schemas/system';
import { db } from '../db';
import { bindContractRoute } from '../middleware/contractMiddleware';

export const systemRouter = Router();

bindContractRoute(systemRouter, systemContracts.getHealth, (_req, res) => {
  const storageMode = process.env.DATABASE_URL ? StorageMode.POSTGRES : StorageMode.JSON;
  const storageOk = Array.isArray(db.activities) && Array.isArray(db.users);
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
