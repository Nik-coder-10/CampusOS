import type Redis from "ioredis";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitBucket>();
let redisClient: Redis | null = null;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

const INCR_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return count
`;

async function redis(): Promise<Redis> {
  if (redisClient) return redisClient;
  const { default: RedisClient } = await import("ioredis");
  redisClient = new RedisClient(process.env.REDIS_URL!, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    lazyConnect: true,
  });
  await redisClient.connect();
  return redisClient;
}

/**
 * Distributed fixed-window limiter backed by Redis when REDIS_URL is set.
 * In production, Redis failure fails closed. Dev uses an in-memory fallback.
 */
export async function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000,
  now = Date.now(),
): Promise<RateLimitResult> {
  if (process.env.REDIS_URL) {
    try {
      const client = await redis();
      const count = Number(await client.eval(INCR_SCRIPT, 1, `rl:${key}`, String(windowMs)));
      return {
        allowed: count <= limit,
        retryAfterSeconds: count <= limit ? 0 : Math.ceil(windowMs / 1000),
      };
    } catch {
      if (process.env.NODE_ENV === "production") {
        return { allowed: false, retryAfterSeconds: Math.ceil(windowMs / 1000) };
      }
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (bucket.count >= limit) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
