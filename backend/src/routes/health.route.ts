import { Router } from 'express';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';

export type DatabaseHealthStatus = 'connected' | 'not_configured' | 'error';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  let database: DatabaseHealthStatus = 'not_configured';

  if (env.DATABASE_URL) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch (error) {
      database = 'error';
      if (env.NODE_ENV !== 'test') {
        console.error('[HealthCheck] Database ping failed:', error);
      }
    }
  }

  res.status(200).json({
    status: 'ok',
    service: 'fp-pemweb-k11-backend',
    database,
    timestamp: new Date().toISOString(),
  });
});
