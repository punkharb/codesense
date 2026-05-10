import * as Sentry from '@sentry/node';
import type { Env } from './env.js';
import { logger } from './logger.js';

let initialized = false;

export function initObservability(env: Env): void {
  if (initialized) return;
  initialized = true;
  if (!env.SENTRY_DSN) {
    logger.debug('[observability] Sentry disabled (no SENTRY_DSN)');
    return;
  }
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
  });
  logger.info('[observability] Sentry initialized');
}

export function captureError(err: unknown, context?: Record<string, unknown>): void {
  if (!initialized) return;
  Sentry.withScope((scope) => {
    if (context) {
      for (const [key, value] of Object.entries(context)) {
        scope.setExtra(key, value);
      }
    }
    Sentry.captureException(err);
  });
}
