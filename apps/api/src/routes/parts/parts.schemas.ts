import { z } from '@hono/zod-openapi';

import type { Part, PartInput } from '../../domain/catalog.js';
import { optionalText, pageSchema, PriceSchema, toChanges } from '../../lib/shared-schemas.js';

export const PartSchema = z
  .object({
    id: z.string(),
    sku: z.string().nullable().openapi({ example: 'FO-1234' }),
    name: z.string().openapi({ example: 'Filtro de aceite' }),
    brand: z.string().nullable(),
    unitPrice: z.number(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('Part');

export const CreatePartSchema = z
  .object({
    sku: optionalText(50),
    name: z.string().trim().min(1).max(200),
    brand: optionalText(100),
    unitPrice: PriceSchema.default(0),
  })
  .openapi('CreatePart');

export const UpdatePartSchema = z
  .object({
    sku: optionalText(50),
    name: z.string().trim().min(1).max(200),
    brand: optionalText(100),
    unitPrice: PriceSchema,
  })
  .partial()
  .openapi('UpdatePart');

export const PartResponseSchema = z
  .object({ success: z.literal(true), data: PartSchema })
  .openapi('PartResponse');

export const PartPageResponseSchema = z
  .object({ success: z.literal(true), data: pageSchema(PartSchema) })
  .openapi('PartPageResponse');

export function toPartDto(part: Part): z.infer<typeof PartSchema> {
  return {
    ...part,
    createdAt: part.createdAt.toISOString(),
    updatedAt: part.updatedAt.toISOString(),
  };
}

export function toPartInput(body: z.infer<typeof CreatePartSchema>): PartInput {
  return {
    sku: body.sku ?? null,
    name: body.name,
    brand: body.brand ?? null,
    unitPrice: body.unitPrice,
  };
}

export function toPartChanges(body: z.infer<typeof UpdatePartSchema>): Partial<PartInput> {
  return toChanges(body);
}
