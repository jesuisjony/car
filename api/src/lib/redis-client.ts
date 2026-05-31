import { Redis as UpstashRedis } from '@upstash/redis';
import IORedis from 'ioredis';

import { env } from '../config/env';

export type RedisKeyValueClient = {
  incr: (key: string) => Promise<number>;
  pexpire: (key: string, ttlMs: number) => Promise<unknown>;
  pttl: (key: string) => Promise<number>;
};

export function createRedisKeyValueClient(): RedisKeyValueClient | null {
  if (env.NODE_ENV === 'test' || !env.REDIS_URL) {
    return null;
  }

  if (env.REDIS_TOKEN) {
    return new UpstashRedis({
      url: env.REDIS_URL,
      token: env.REDIS_TOKEN,
    });
  }

  return new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: false,
  });
}
