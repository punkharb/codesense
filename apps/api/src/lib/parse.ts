import { ZodError, type ZodSchema } from 'zod';
import { HttpError } from './http-error.js';

export function parseOrThrow<T>(schema: ZodSchema<T>, value: unknown): T {
  try {
    return schema.parse(value);
  } catch (err) {
    if (err instanceof ZodError) {
      throw new HttpError(400, 'invalid_request', 'BAD_REQUEST', { issues: err.issues });
    }
    throw err;
  }
}

export async function parseJson<T>(
  bodyPromise: Promise<unknown> | unknown,
  schema: ZodSchema<T>,
): Promise<T> {
  let raw: unknown;
  try {
    raw = await bodyPromise;
  } catch {
    throw new HttpError(400, 'invalid_json', 'BAD_REQUEST');
  }
  return parseOrThrow(schema, raw ?? {});
}
