import "server-only";
import { env } from "@/env";
import { features } from "@/server/config";
import { AppError } from "@/server/errors";
import { hashIp, log } from "@/server/log";

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const memoryStore = new Map<string, MemoryBucket>();

function checkMemoryRateLimit(opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const existing = memoryStore.get(opts.key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + opts.windowSeconds * 1000;
    memoryStore.set(opts.key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - 1),
      resetAt,
    };
  }

  existing.count += 1;
  const allowed = existing.count <= opts.limit;
  return {
    allowed,
    remaining: Math.max(0, opts.limit - existing.count),
    resetAt: existing.resetAt,
  };
}

async function checkUpstashRateLimit(
  opts: RateLimitOptions,
): Promise<RateLimitResult> {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    return checkMemoryRateLimit(opts);
  }

  const windowBucket = Math.floor(Date.now() / (opts.windowSeconds * 1000));
  const redisKey = `tr:rl:${opts.key}:${windowBucket}`;
  const resetAt = (windowBucket + 1) * opts.windowSeconds * 1000;

  try {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["EXPIRE", redisKey, opts.windowSeconds + 1, "NX"],
      ]),
      cache: "no-store",
    });

    if (!res.ok) {
      log.warn("rate_limit.upstash_http_error", { status: res.status });
      return checkMemoryRateLimit(opts);
    }

    const payload = (await res.json()) as Array<{ result?: number }>;
    const count = Number(payload[0]?.result ?? 1);
    return {
      allowed: count <= opts.limit,
      remaining: Math.max(0, opts.limit - count),
      resetAt,
    };
  } catch {
    log.warn("rate_limit.upstash_fallback", { key: opts.key });
    return checkMemoryRateLimit(opts);
  }
}

export async function checkRateLimit(
  opts: RateLimitOptions,
): Promise<RateLimitResult> {
  if (features.distributedRateLimit) {
    return checkUpstashRateLimit(opts);
  }
  return checkMemoryRateLimit(opts);
}

/**
 * Enforces a rate limit for an action or route, throwing AppError("RATE_LIMITED") if exceeded.
 */
export async function enforceRateLimit(
  scope: string,
  identifier: string | null | undefined,
  opts: { limit: number; windowSeconds: number },
): Promise<void> {
  if (env.NODE_ENV === "test") return;
  const keyId = hashIp(identifier) ?? "anonymous";
  const result = await checkRateLimit({
    key: `${scope}:${keyId}`,
    limit: opts.limit,
    windowSeconds: opts.windowSeconds,
  });
  if (!result.allowed) {
    throw AppError.rateLimited();
  }
}
