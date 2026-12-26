import pino from 'pino';
import type { Logger } from 'pino';
import { env } from '../config/env.js';

const LEVELS = { production: 'info', development: 'debug', test: 'silent' } as const;

export const logger: Logger = pino({
  level: LEVELS[env.NODE_ENV],
  // set-cookie тоже: в ответе на вход лежит действующая сессия
  redact: [
    'req.headers.cookie',
    'req.headers.authorization',
    'req.headers["proxy-authorization"]',
    'res.headers["set-cookie"]',
  ],
  transport:
    env.NODE_ENV === 'production'
      ? undefined
      : {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
});
