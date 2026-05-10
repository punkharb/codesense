import type { MiddlewareHandler } from 'hono';
import { HttpError } from '../lib/http-error.js';

interface Bucket {
  tokens: number;
  lastRefillMs: number;
}

interface Options {
  key: string;
  capacity: number;
  refillPerSec: number;
}

const buckets = new Map<string, Bucket>();

export function clearRateLimitState(): void {
  buckets.clear();
}

function take(bucketKey: string, opts: Options): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = buckets.get(bucketKey);
  if (!existing) {
    buckets.set(bucketKey, { tokens: opts.capacity - 1, lastRefillMs: now });
    return { ok: true, retryAfterSec: 0 };
  }
  const elapsedSec = (now - existing.lastRefillMs) / 1000;
  const refilled = Math.min(opts.capacity, existing.tokens + elapsedSec * opts.refillPerSec);
  if (refilled >= 1) {
    existing.tokens = refilled - 1;
    existing.lastRefillMs = now;
    return { ok: true, retryAfterSec: 0 };
  }
  existing.tokens = refilled;
  existing.lastRefillMs = now;
  const deficit = 1 - refilled;
  const wait = Math.ceil(deficit / opts.refillPerSec);
  return { ok: false, retryAfterSec: Math.max(1, wait) };
}

export function rateLimit(opts: Options): MiddlewareHandler {
  return async (c, next) => {
    if (process.env.RATE_LIMIT_DISABLED === '1') {
      return next();
    }
    const session = c.req.header('x-session-id') ?? 'anon';
    const ip =
      c.req.header('cf-connecting-ip') ??
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
      'unknown';
    const bucketKey = `${opts.key}:${session}:${ip}`;
    const result = take(bucketKey, opts);
    if (!result.ok) {
      c.header('Retry-After', String(result.retryAfterSec));
      throw new HttpError(429, 'rate_limited', 'RATE_LIMITED', {
        retryAfterSec: result.retryAfterSec,
      });
    }
    return next();
  };
}

// Pre-configured rate limits per endpoint family.
export const limits = {
  generateProblem: rateLimit({ key: 'gen', capacity: 3, refillPerSec: 10 / 3600 }),
  submission: rateLimit({ key: 'submit', capacity: 5, refillPerSec: 30 / 3600 }),
  battleCreate: rateLimit({ key: 'battle:create', capacity: 3, refillPerSec: 10 / 3600 }),
  battleSubmit: rateLimit({ key: 'battle:submit', capacity: 10, refillPerSec: 60 / 3600 }),
  translate: rateLimit({ key: 'translate', capacity: 5, refillPerSec: 20 / 3600 }),
};
