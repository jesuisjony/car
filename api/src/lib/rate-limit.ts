import { Redis } from '@upstash/redis';
import IORedis from 'ioredis';

import { env } from '../config/env';

type RateLimitInput = {
  scope: string;
  identifier: string;
  limit: number;
  windowMs: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

type MemoryBucket = {
  count: number;
  resetAtMs: number;
};

const RATE_LIMIT_KEY_PREFIX = 'rate-limit';
const memoryBuckets = new Map<string, MemoryBucket>();

type RateLimitRedisClient = {
  incr: (key: string) => Promise<number>;
  pexpire: (key: string, ttlMs: number) => Promise<unknown>;
  pttl: (key: string) => Promise<number>;
};

function createRateLimitRedisClient(): RateLimitRedisClient | null {
  if (env.NODE_ENV === 'test' || !env.REDIS_URL) {
    return null;
  }

  if (env.REDIS_TOKEN) {
    return new Redis({
      url: env.REDIS_URL!,
      token: env.REDIS_TOKEN!,
    });
  }

  return new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: false,
  });
}

const redisClient = createRateLimitRedisClient();

function buildRedisKey(input: Pick<RateLimitInput, 'scope' | 'identifier'>): string {
  return `${RATE_LIMIT_KEY_PREFIX}:${input.scope}:${encodeURIComponent(input.identifier)}`;
}

function toRetryAfterSeconds(ttlMs: number, fallbackWindowMs: number): number {
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    return Math.max(1, Math.ceil(fallbackWindowMs / 1000));
  }

  return Math.max(1, Math.ceil(ttlMs / 1000));
}

function consumeInMemory(input: { key: string; limit: number; windowMs: number }): RateLimitResult {
  const nowMs = Date.now();
  const current = memoryBuckets.get(input.key);

  if (!current || current.resetAtMs <= nowMs) {
    memoryBuckets.set(input.key, {
      count: 1,
      resetAtMs: nowMs + input.windowMs,
    });

    return {
      allowed: true,
      remaining: Math.max(0, input.limit - 1),
      retryAfterSeconds: Math.max(1, Math.ceil(input.windowMs / 1000)),
    };
  }

  current.count += 1;
  memoryBuckets.set(input.key, current);

  return {
    allowed: current.count <= input.limit,
    remaining: Math.max(0, input.limit - current.count),
    retryAfterSeconds: toRetryAfterSeconds(current.resetAtMs - nowMs, input.windowMs),
  };
}

async function consumeWithRedis(input: {
  key: string;
  limit: number;
  windowMs: number;
}): Promise<RateLimitResult> {
  const count = await redisClient!.incr(input.key);

  if (count === 1) {
    await redisClient!.pexpire(input.key, input.windowMs);
  }

  let ttlMs = await redisClient!.pttl(input.key);

  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    await redisClient!.pexpire(input.key, input.windowMs);
    ttlMs = input.windowMs;
  }

  return {
    allowed: count <= input.limit,
    remaining: Math.max(0, input.limit - count),
    retryAfterSeconds: toRetryAfterSeconds(ttlMs, input.windowMs),
  };
}

export async function consumeRateLimit(input: RateLimitInput): Promise<RateLimitResult> {
  const key = buildRedisKey({
    scope: input.scope,
    identifier: input.identifier,
  });

  if (!redisClient) {
    return consumeInMemory({
      key,
      limit: input.limit,
      windowMs: input.windowMs,
    });
  }

  try {
    return await consumeWithRedis({
      key,
      limit: input.limit,
      windowMs: input.windowMs,
    });
  } catch {
    return consumeInMemory({
      key,
      limit: input.limit,
      windowMs: input.windowMs,
    });
  }
}

export function clearRateLimitStateForTests(): void {
  memoryBuckets.clear();
}
