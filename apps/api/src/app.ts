import express from "express";
import type { Express } from "express";
import helmet from "helmet";
import cors from "cors";
import { pinoHttp } from "pino-http";
import { healthRouter } from "./routes/health.js";
import { env } from "./config/env.js";
import { notFound } from "./middlewares/not-found.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { logger } from "./lib/logger.js";


export function createApp(): Express {
    const app = express();

    app.use(helmet());
    app.use(cors({
        origin: env.WEB_ORIGIN,
        credentials: true
    }));
    app.use(express.json({ limit: '100kb' }));

    pinoHttp({ 
        logger,
        autoLogging: { ignore: (req) => req.url === '/health' } }
    );
    app.use('/api', healthRouter)
    app.use(notFound);
    app.use(errorHandler);
    return app;
}