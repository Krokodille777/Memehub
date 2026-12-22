import express from "express";
import type { Express } from "express";
import session from "express-session";
import {RedisStore} from "connect-redis";
import helmet from "helmet";
import cors from "cors";
import { pinoHttp } from "pino-http";
import { healthRouter } from "./routes/health.js";
import { authRouter } from "./routes/auth.js";
import { env } from "./config/env.js";
import { notFound } from "./middlewares/not-found.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { logger } from "./lib/logger.js";
import { redis } from "./lib/redis.js";



export function createApp(): Express {
    const app = express();

    app.use(helmet());
    app.use(cors({
        origin: env.WEB_ORIGIN,
        credentials: true
    }));
    app.use(express.json({ limit: '100kb' }));

    app.use(session({
        store: new RedisStore({ client: redis, prefix: "sess:"}),
        name: "sid",
        secret: env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            secure: env.NODE_ENV === "production",
            maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
        },
    }));

    app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/health' } }));
    app.use('/api', healthRouter);
    app.use('/api/auth', authRouter);
    app.use(notFound);
    app.use(errorHandler);

    return app;
}