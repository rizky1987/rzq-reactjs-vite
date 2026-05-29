import Redis from 'ioredis';
import { logger } from '@/lib/logger';

/**
 * Minimal interface covering the Redis operations used by this app.
 * Pass this type in service dependencies so tests can inject a mock instead of a real connection.
 */
export interface Cache {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, expiryMode: 'EX', time: number): Promise<string | null>;
  del(key: string): Promise<number>;
}

const globalForRedis = globalThis as unknown as { redis: Redis };

const createRedisInstance = (): Redis => {
  const client = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 5) return null;
      return 2000;
    },
  });

  client.on('error', (error) => {
    logger.error('The ioredis background connection dropped or failed to connect.', error, {
      location: 'lib/redis.ts -> client.on(error)',
    });
  });

  client.on('connect', () => {
    console.log('✅ Connected to Redis successfully.');
  });

  return client;
};

export const redis: Cache = globalForRedis.redis ?? createRedisInstance();

if (process.env.NODE_ENV !== 'production') {
  (globalForRedis as { redis: Cache }).redis = redis;
}
