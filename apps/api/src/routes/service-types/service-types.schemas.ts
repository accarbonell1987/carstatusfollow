import { z } from '@hono/zod-openapi';

import type { ServiceType, ServiceTypeInput } from '../../domain/catalog.js';
import { optionalText, pageSchema, PriceSchema, toChanges } from '../../lib/shared-schemas.js';

export const ServiceTypeSchema = z
  .object({
    id: z.string(),
    name: z.string().openapi({ example: 'Cambio de aceite y filtro' }),
    description: z.string().nullable(),
    defaultLaborPrice: z.number(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('ServiceType');

export const CreateServiceTypeSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    description: optionalText(2000),
    defaultLaborPrice: PriceSchema.default(0),
  })
  .openapi('CreateServiceType');

export const UpdateServiceTypeSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    description: optionalText(2000),
    defaultLaborPrice: PriceSchema,
  })
  .partial()
  .openapi('UpdateServiceType');

export const ServiceTypeResponseSchema = z
  .object({ success: z.literal(true), data: ServiceTypeSchema })
  .openapi('ServiceTypeResponse');

export const ServiceTypePageResponseSchema = z
  .object({ success: z.literal(true), data: pageSchema(ServiceTypeSchema) })
  .openapi('ServiceTypePageResponse');

export function toServiceTypeDto(serviceType: ServiceType): z.infer<typeof ServiceTypeSchema> {
  return {
    ...serviceType,
    createdAt: serviceType.createdAt.toISOString(),
    updatedAt: serviceType.updatedAt.toISOString(),
  };
}

export function toServiceTypeInput(
  body: z.infer<typeof CreateServiceTypeSchema>
): ServiceTypeInput {
  return {
    name: body.name,
    description: body.description ?? null,
    defaultLaborPrice: body.defaultLaborPrice,
  };
}

export function toServiceTypeChanges(
  body: z.infer<typeof UpdateServiceTypeSchema>
): Partial<ServiceTypeInput> {
  return toChanges(body);
}
