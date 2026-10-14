import { z } from '@hono/zod-openapi';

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
