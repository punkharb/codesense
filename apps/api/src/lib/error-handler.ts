import type { ErrorHandler } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { ApiError, ErrorCode } from '@codesense/shared';
import { ZodError } from 'zod';
import { HttpError } from './http-error.js';
import { logger } from './logger.js';

export const errorHandler: ErrorHandler = (err, c) => {
  const requestId = c.get('requestId') ?? '';
  const envelope = toEnvelope(err, requestId);
  const status = (envelope.status ?? 500) as ContentfulStatusCode;

  logger.error(
    {
      requestId,
      status,
      code: envelope.body.code,
      message: envelope.body.error,
      err: status >= 500 ? err : undefined,
    },
    'request error',
  );

  return c.json(envelope.body, status);
};

interface Envelope {
  status: number;
  body: ApiError;
}

function toEnvelope(err: unknown, requestId: string): Envelope {
  if (err instanceof HttpError) {
    const body: ApiError = {
      error: err.message,
      code: err.code,
    };
    if (requestId) body.requestId = requestId;
    if (err.details !== undefined) {
      const detailsObj = err.details as Record<string, unknown>;
      if (err.code === 'RATE_LIMITED' && typeof detailsObj.retryAfterSec === 'number') {
        body.retryAfterSec = detailsObj.retryAfterSec;
      } else if (err.code === 'BAD_REQUEST' && detailsObj.issues !== undefined) {
        body.issues = detailsObj.issues;
      } else if (err.code === 'QUOTA_EXCEEDED') {
        body.details = {
          used: detailsObj.used,
          limit: detailsObj.limit,
          resetAt: detailsObj.resetAt,
          action: detailsObj.action,
        };
      } else {
        body.details = err.details;
      }
    }
    return { status: err.status, body };
  }

  if (err instanceof ZodError) {
    const body: ApiError = {
      error: 'invalid_request',
      code: 'BAD_REQUEST',
      issues: err.issues,
    };
    if (requestId) body.requestId = requestId;
    return { status: 400, body };
  }

  const message = err instanceof Error ? err.message : 'Internal Server Error';
  const body: ApiError = {
    error: message,
    code: 'INTERNAL' satisfies ErrorCode,
  };
  if (requestId) body.requestId = requestId;
  return { status: 500, body };
}
