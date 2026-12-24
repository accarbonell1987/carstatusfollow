import { z } from '@hono/zod-openapi';

import { MAX_PRICE } from '../domain/part-price-change.js';

export const ErrorResponseSchema = z
  .object({
    success: z.literal(false),
    error: z.object({
      code: z.string().openapi({ example: 'NOT_FOUND' }),
      message: z.string(),
      details: z.unknown().optional(),
    }),
  })
  .openapi('ErrorResponse');

/** Query of every list endpoint; mirrors @core/core's FilterParams. */
export const PageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
});

export const IdParamSchema = z.object({
  id: z
    .string()
    .min(1)
    .openapi({ param: { name: 'id', in: 'path' } }),
});

export const DeletedResponseSchema = z
  .object({ success: z.literal(true), data: z.object({ deleted: z.literal(true) }) })
  .openapi('DeletedResponse');

/** Optional text input: absent, null or "" all mean "no value". */
export const optionalText = (maxLength: number) => z.string().max(maxLength).nullable().optional();

export function pageSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    data: z.array(item),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
  });
}

export function errorResponse(description: string) {
  return { content: { 'application/json': { schema: ErrorResponseSchema } }, description };
}

/** A price in the shop's currency, kept to cents. */
export const PriceSchema = z
  .number()
  .min(0)
  .max(MAX_PRICE)
  .transform((value) => Math.round(value * 100) / 100)
  .openapi({ example: 45000 });

/** Keeps only the fields the body actually carried, so a partial update leaves the rest. */
export function toChanges<T extends object>(
  body: T
): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined)) as {
    [K in keyof T]?: Exclude<T[K], undefined>;
  };
}

/** A real calendar day: "2026-02-30" matches the pattern but is rejected. */
export const CalendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => new Date(`${value}T00:00:00Z`).toISOString().startsWith(value), {
    message: 'Not a valid date',
  })
  .openapi({ example: '2026-11-15' });
