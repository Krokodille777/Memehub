import { RATE_LIMITS } from '@memehub/shared';
import type { NextFunction, Request, Response } from 'express';
import { RateLimiterRedis, RateLimiterRes } from 'rate-limiter-flexible';
import { TooManyRequestsError } from '../lib/errors.js';
import { redis } from '../lib/redis.js';

type LimitName = keyof typeof RATE_LIMITS;
type KeyGetter = (req: Request) => string;

function createRateLimit(name: LimitName, getKey: KeyGetter) {
  const limiter = new RateLimiterRedis({
    storeClient: redis,
    useRedisPackage: true, // у нас пакет redis, а не ioredis
    keyPrefix: `rl:${name}`,
    ...RATE_LIMITS[name],
  });

  async function middleware(req: Request, _res: Response, next: NextFunction) {
    try {
      await limiter.consume(getKey(req));
    } catch (err) {
      if (err instanceof RateLimiterRes) {
        throw new TooManyRequestsError(Math.ceil(err.msBeforeNext / 1000));
      }
      throw err; // сбой Redis: это 500, а не 429
    }
    next();
  }

  async function reset(req: Request) {
    await limiter.delete(getKey(req));
  }

  return { middleware, reset };
}

const byIp: KeyGetter = (req) => req.ip ?? 'unknown';

// Лимиты по пользователю ставить только ПОСЛЕ requireAuth
const byUser: KeyGetter = (req) => String(req.user!.id);

const byIpAndEmail: KeyGetter = (req) => {
  const email = String(req.body?.email ?? '').toLowerCase();
  return `${byIp(req)}:${email}`;
};

export const globalLimit = createRateLimit('global', byIp);
export const registerLimit = createRateLimit('register', byIp);
export const loginLimit = createRateLimit('login', byIpAndEmail);
export const memePostLimit = createRateLimit('memePost', byUser);
export const commentLimit = createRateLimit('comment', byUser);
export const voteLimit = createRateLimit('vote', byUser);
export const reportLimit = createRateLimit('report', byUser);
