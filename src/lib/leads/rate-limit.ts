import 'server-only';

import {Ratelimit} from '@upstash/ratelimit';
import {Redis} from '@upstash/redis';

import {COMPANY} from '@/content/company';
import type {ValidatedServerEnv} from '@/lib/env';

const WINDOW_MS = 60 * 60 * 1000;

/**
 * In-memory per-process rate limiter used strictly as a local development / single-node
 * fallback when Upstash Redis credentials are not configured. Serverless production deploys
 * must provide UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for shared enforcement.
 */
const memoryBuckets = new Map<string, number[]>();

let cachedUpstash: Ratelimit | null = null;
let cachedUpstashKey = '';

function getUpstashLimiter(env: ValidatedServerEnv): Ratelimit | null {
  if (!env.upstashRedisRestUrl || !env.upstashRedisRestToken) {
    return null;
  }
  const key = `${env.upstashRedisRestUrl}|${env.upstashRedisRestToken}`;
  if (!cachedUpstash || cachedUpstashKey !== key) {
    const redis = new Redis({
      url: env.upstashRedisRestUrl,
      token: env.upstashRedisRestToken,
    });
    cachedUpstash = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(COMPANY.rateLimitMaxPerHour, '1 h'),
      prefix: 'huurbaken:lead:rl',
    });
    cachedUpstashKey = key;
  }
  return cachedUpstash;
}

export async function checkLeadRateLimit(
  ipHash: string,
  env: ValidatedServerEnv,
): Promise<{allowed: boolean; remaining: number}> {
  const upstash = getUpstashLimiter(env);
  if (upstash) {
    const res = await upstash.limit(ipHash);
    return {allowed: res.success, remaining: res.remaining};
  }

  const now = Date.now();
  const windowStart = now - WINDOW_MS;
  const timestamps = (memoryBuckets.get(ipHash) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= COMPANY.rateLimitMaxPerHour) {
    memoryBuckets.set(ipHash, timestamps);
    return {allowed: false, remaining: 0};
  }

  timestamps.push(now);
  memoryBuckets.set(ipHash, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, COMPANY.rateLimitMaxPerHour - timestamps.length),
  };
}
