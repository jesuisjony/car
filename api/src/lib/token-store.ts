import { Redis as UpstashRedis } from '@upstash/redis';
import IORedis from 'ioredis';

import { env } from '../config/env';

type InMemoryStore = Map<string, string>;
type TokenStoreClient = {
  set: (key: string, value: string) => Promise<void>;
  get: (key: string) => Promise<string | null>;
  del: (key: string) => Promise<void>;
};

const memoryStore: InMemoryStore = new Map();

function createTokenStoreClient(): TokenStoreClient | null {
  if (!env.REDIS_URL) {
    return null;
  }

  // Upstash REST mode: requires both URL and token.
  if (env.REDIS_TOKEN) {
    const upstash = new UpstashRedis({
      url: env.REDIS_URL,
      token: env.REDIS_TOKEN,
    });

    return {
      async set(key: string, value: string): Promise<void> {
        await upstash.set(key, value);
      },
      async get(key: string): Promise<string | null> {
        const value = await upstash.get<string>(key);
        return value ?? null;
      },
      async del(key: string): Promise<void> {
        await upstash.del(key);
      },
    };
  }

  // Standard Redis mode: suitable for Railway Redis and local redis:// URLs.
  const redis = new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: 2,
    enableReadyCheck: false,
  });

  return {
    async set(key: string, value: string): Promise<void> {
      await redis.set(key, value);
    },
    async get(key: string): Promise<string | null> {
      return await redis.get(key);
    },
    async del(key: string): Promise<void> {
      await redis.del(key);
    },
  };
}

const tokenStoreClient = createTokenStoreClient();

export async function setRefreshToken(userId: string, token: string): Promise<void> {
  const key = `refresh:${userId}`;
  if (tokenStoreClient) {
    await tokenStoreClient.set(key, token);
    return;
  }
  memoryStore.set(key, token);
}

export async function getRefreshToken(userId: string): Promise<string | null> {
  const key = `refresh:${userId}`;
  if (tokenStoreClient) {
    return await tokenStoreClient.get(key);
  }
  return memoryStore.get(key) ?? null;
}

export async function clearRefreshToken(userId: string): Promise<void> {
  const key = `refresh:${userId}`;
  if (tokenStoreClient) {
    await tokenStoreClient.del(key);
    return;
  }
  memoryStore.delete(key);
}
