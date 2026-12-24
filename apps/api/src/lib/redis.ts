import { createClient } from 'redis';
import { env } from '../config/env.js';
import { logger } from './logger.js';

export const redis = createClient({
  url: env.REDIS_URL,
  // Если Redis недоступен, команды сразу падают с ошибкой, а не копятся в очереди:
  // иначе HTTP-запросы зависали бы до его восстановления
  disableOfflineQueue: true,
});

redis.on('error', (err) => logger.error(err, 'Redis error'));
