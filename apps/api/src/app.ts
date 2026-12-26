import cors from 'cors';
import express from 'express';
import type { Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { UPLOAD_DIR } from './lib/storage.js';
import { errorHandler } from './middlewares/error-handler.js';
import { notFound } from './middlewares/not-found.js';
import { globalLimit } from './middlewares/rate-limit.js';
import { sessionMiddleware } from './middlewares/session.js';
import { authRouter } from './routes/auth.js';
import { categoriesRouter } from './routes/categories.js';
import { commentsRouter } from './routes/comments.js';
import { healthRouter } from './routes/health.js';
import { memesRouter } from './routes/memes.js';

export function createApp(): Express {
  const app = express();
  // Для корректной работы сессий за обратным прокси (например, в Docker)
  app.set('trust proxy', 1);

  // Логгер первым, чтобы в лог попадали и запросы, отклонённые другими middleware
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/api/health' } }));
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));

  // Health-check и картинки не требуют сессии и не расходуют лимит запросов.
  // immutable: имя файла — UUID, его содержимое никогда не меняется
  app.use('/api', healthRouter);
  app.use('/api/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true }));

  app.use('/api', globalLimit.middleware);
  app.use(express.json({ limit: '100kb' }));
  app.use(sessionMiddleware);

  app.use('/api/auth', authRouter);
  app.use('/api/categories', categoriesRouter);
  app.use('/api/memes', memesRouter);
  app.use('/api/comments', commentsRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
