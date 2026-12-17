import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ok', db: 'ok', uptime: process.uptime() });
  } catch (error) {
    logger.error(error);
    res.status(503).json({ status: 'error', db: 'down' });
  }
});
