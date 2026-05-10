import type { MiddlewareHandler } from 'hono';
import { runWithUsageContext } from '../services/ai/usage-log.js';

export const usageContext: MiddlewareHandler = async (c, next) => {
  const id = c.get('identity');
  const requestId = c.get('requestId') ?? null;
  await runWithUsageContext(
    {
      userId: id?.userId ?? null,
      sessionId: id?.sessionId ?? null,
      requestId,
    },
    () => next(),
  );
};
