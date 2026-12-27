import { RedisStore } from 'connect-redis';
import session from 'express-session';
import { env } from '../config/env.js';
import { redis } from '../lib/redis.js';

export const SESSION_COOKIE = 'sid';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const sessionMiddleware = session({
  store: new RedisStore({ client: redis, prefix: 'sess:' }),
  name: SESSION_COOKIE,
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: WEEK_MS,
  },
});
