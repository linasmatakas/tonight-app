import { Router } from 'express';
import { systemContracts } from '#shared/schemas/system';
import { bindContractRoute } from '../middleware/contractMiddleware';

export const systemRouter = Router();

bindContractRoute(systemRouter, systemContracts.getHealth, (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
