import type { ErrorCode } from '@codesense/shared';

export class HttpError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly details?: unknown;

  constructor(status: number, message: string, code?: ErrorCode, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code ?? deriveCode(status);
    this.details = details;
  }
}

function deriveCode(status: number): ErrorCode {
  if (status === 400) return 'BAD_REQUEST';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 422) return 'TESTS_FAILING';
  if (status === 429) return 'RATE_LIMITED';
  return 'INTERNAL';
}
