import type { z } from 'zod';
import { ApiError } from './ApiError';

/** Parse untrusted input with a zod schema, throwing a 400 with field errors on failure. */
export function parse<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const flat = result.error.flatten();
    const first = Object.values(flat.fieldErrors).flat()[0] ?? flat.formErrors[0] ?? 'Invalid input';
    throw new ApiError(422, 'VALIDATION_ERROR', String(first), flat.fieldErrors);
  }
  return result.data;
}
