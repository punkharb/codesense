import type { MiddlewareHandler } from 'hono';
import { logger } from '../lib/logger.js';

const HEADER = 'x-request-id';

export const requestId: MiddlewareHandler = async (c, next) => {
  const incoming = c.req.header(HEADER);
  const id = incoming && incoming.length <= 64 ? incoming : crypto.randomUUID();
  c.set('requestId', id);
  c.header(HEADER, id);
  const start = Date.now();
  try {
    await next();
  } finally {
    const durationMs = Date.now() - start;
    logger.info(
      {
        requestId: id,
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        durationMs,
      },
      'request',
    );
  }
};

declare module 'hono' {
  interface ContextVariableMap {
    requestId: string;
  }
}
