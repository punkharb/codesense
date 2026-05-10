import type { MiddlewareHandler } from 'hono';
import { HttpError } from '../lib/http-error.js';
import { probe, type QuotaAction } from '../services/quota.js';

export function quota(action: QuotaAction): MiddlewareHandler {
  return async (c, next) => {
    const id = c.get('identity');
    const sessionId = id?.sessionId ?? '';
    const plan = id?.plan ?? 'free';
    const type = id?.type ?? 'anon';
    if (plan === 'pro') {
      return next();
    }
    const result = await probe(action, id?.userId ?? null, sessionId, plan, type);
    if (result.used >= result.limit) {
      throw new HttpError(402, 'quota_exceeded', 'QUOTA_EXCEEDED', {
        used: result.used,
        limit: result.limit,
        resetAt: result.resetAt,
        action,
      });
    }
    return next();
  };
}
