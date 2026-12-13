import { Redis } from "@upstash/redis";

type Bucket = {
  count: number;
  resetAt: number;
};

const memoryBuckets = new Map<string, Bucket>();

function redisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
  );
}

function getRedis(): Redis | null {
  if (!redisConfigured()) return null;
  return Redis.fromEnv();
}

/** Drop stale keys so a long-lived process does not grow forever. */
function pruneMemory(now: number) {
  if (memoryBuckets.size < 2_000) return;
  for (const [key, bucket] of memoryBuckets) {
    if (bucket.resetAt <= now) memoryBuckets.delete(key);
  }
}

function rateLimitMemory(
  key: string,
  limit: number,
  windowMs: number,
): { ok: true; remaining: number } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  pruneMemory(now);

  const existing = memoryBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }

  if (existing.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { ok: true, remaining: limit - existing.count };
}

/**
 * Fixed-window rate limit. Uses Upstash Redis when configured (shared across
 * Vercel instances); otherwise in-memory for local `next dev`.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<
  { ok: true; remaining: number } | { ok: false; retryAfterSec: number }
> {
  const redis = getRedis();
  if (!redis) return rateLimitMemory(key, limit, windowMs);

  const redisKey = `rl:${key}`;
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));

  try {
    const count = await redis.incr(redisKey);
    if (count === 1) {
      await redis.expire(redisKey, windowSec);
    }
    if (count > limit) {
      const ttl = await redis.ttl(redisKey);
      return {
        ok: false,
        retryAfterSec: Math.max(1, ttl > 0 ? ttl : windowSec),
      };
    }
    return { ok: true, remaining: Math.max(0, limit - count) };
  } catch {
    // Fail open to memory if Redis is unreachable.
    return rateLimitMemory(key, limit, windowMs);
  }
}

/** Shared duplicate-pin guard (Redis TTL or memory). */
export async function claimDuplicatePin(
  key: string,
  windowMs: number,
): Promise<{ duplicate: boolean }> {
  const redis = getRedis();
  if (!redis) {
    const now = Date.now();
    const prev = memoryBuckets.get(`dup:${key}`);
    if (prev && prev.resetAt > now) return { duplicate: true };
    memoryBuckets.set(`dup:${key}`, { count: 1, resetAt: now + windowMs });
    return { duplicate: false };
  }

  const redisKey = `dup:${key}`;
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  try {
    const set = await redis.set(redisKey, "1", {
      nx: true,
      ex: windowSec,
    });
    return { duplicate: set === null };
  } catch {
    return { duplicate: false };
  }
}

/** Free a claim so a failed create can be retried immediately. */
export async function releaseDuplicatePin(key: string): Promise<void> {
  memoryBuckets.delete(`dup:${key}`);
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.del(`dup:${key}`);
  } catch {
    /* ignore */
  }
}
