import { z } from '@hono/zod-openapi';

import type { VehicleSummary } from '../../domain/vehicle-summary.js';

export const VehicleSummarySchema = z
  .object({
    id: z.string(),
    vehicleId: z.string(),
    text: z.string(),
    alerts: z.array(z.string()),
    isCurrent: z.boolean().openapi({ description: 'False once the history changed after it' }),
    hasAudio: z.boolean(),
    createdAt: z.string().datetime(),
  })
  .openapi('VehicleSummary');

export const VehicleSummaryResponseSchema = z.object({
  success: z.literal(true),
  data: VehicleSummarySchema,
});

export const MaybeVehicleSummaryResponseSchema = z.object({
  success: z.literal(true),
  data: VehicleSummarySchema.nullable(),
});

export const SummaryAudioResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    url: z.string().openapi({ description: 'Signed link, valid for a short while' }),
    contentType: z.string(),
  }),
});

export function toVehicleSummaryDto(summary: VehicleSummary): z.infer<typeof VehicleSummarySchema> {
  return { ...summary, createdAt: summary.createdAt.toISOString() };
}
