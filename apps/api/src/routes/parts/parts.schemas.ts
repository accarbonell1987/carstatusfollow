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

export const PreviewPartPriceChangeSchema = z
  .object({
    percent: z
      .number()
      .openapi({ example: 7.5, description: 'Positive raises, negative lowers; up to 2 decimals' }),
    brand: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .nullable()
      .openapi({ description: 'Only the parts of this brand; null is every part' }),
  })
  .openapi('PreviewPartPriceChange');

const PreviewTokenSchema = z.string().min(1).max(128);

export const ApplyPartPriceChangeSchema = PreviewPartPriceChangeSchema.extend({
  previewToken: PreviewTokenSchema,
}).openapi('ApplyPartPriceChange');

export const PriceChangeParamSchema = z.object({ previewToken: PreviewTokenSchema });

export const PartPriceChangePreviewResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      total: z.number().int(),
      changed: z.number().int(),
      unpriced: z.number().int(),
      examples: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          brand: z.string().nullable(),
          before: z.number(),
          after: z.number(),
        })
      ),
      previewToken: z.string(),
    }),
  })
  .openapi('PartPriceChangePreviewResponse');

export const PartPriceChangeResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      changed: z.number().int(),
      isRepeat: z
        .boolean()
        .openapi({ description: 'It was already applied; nothing was written this time' }),
    }),
  })
  .openapi('PartPriceChangeResponse');

export const PartPriceChangeStatusResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      changed: z
        .number()
        .int()
        .nullable()
        .openapi({ description: 'How many prices it changed; null if it was not applied' }),
    }),
  })
  .openapi('PartPriceChangeStatusResponse');

export const PartBrandsResponseSchema = z
  .object({ success: z.literal(true), data: z.array(z.string()) })
  .openapi('PartBrandsResponse');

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
