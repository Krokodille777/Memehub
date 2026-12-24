import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { redis } from './lib/redis.js';
import { ensureUploadDir } from './lib/storage.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

await ensureUploadDir();
await redis.connect();

const server = createApp().listen(env.PORT, (error) => {
  if (error) {
    logger.fatal(error, 'Failed to start server');
    process.exit(1);
  }
  logger.info(`API listening on http://localhost:${env.PORT}`);
});

let shuttingDown = false;

function shutdown(reason: string, exitCode = 0) {
  // Второй вызов server.close() упал бы с ERR_SERVER_NOT_RUNNING
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`Shutting down: ${reason}`);

  // Страховка на случай, если какой-то запрос завис
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();

  server.close(async () => {
    try {
      await Promise.all([prisma.$disconnect(), redis.close()]);
      logger.info('Shutdown complete');
      process.exit(exitCode);
    } catch (error) {
      logger.error(error, 'Shutdown failed');
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('uncaughtException', (error) => {
  logger.fatal(error, 'Uncaught exception');
  shutdown('uncaughtException', 1);
});
process.on('unhandledRejection', (reason) => {
  logger.fatal(reason, 'Unhandled rejection');
  shutdown('unhandledRejection', 1);
});
