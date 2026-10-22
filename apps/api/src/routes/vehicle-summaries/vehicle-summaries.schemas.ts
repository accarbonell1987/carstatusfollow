import { z } from '@hono/zod-openapi';

import { MAX_QUESTION_LENGTH, type VehicleAnswer } from '../../domain/vehicle-question.js';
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

export const AskVehicleSchema = z
  .object({ question: z.string().trim().min(1).max(MAX_QUESTION_LENGTH) })
  .openapi('AskVehicle');

const VehicleAnswerSchema = z
  .object({
    question: z.string(),
    answer: z.string(),
    orders: z
      .array(z.object({ id: z.string(), number: z.number().int(), openedAt: z.string() }))
      .openapi({ description: 'The orders the answer comes from, most relevant first' }),
  })
  .openapi('VehicleAnswer');

export const VehicleAnswerResponseSchema = z.object({
  success: z.literal(true),
  data: VehicleAnswerSchema,
});

export function toVehicleAnswerDto(answer: VehicleAnswer): z.infer<typeof VehicleAnswerSchema> {
  return {
    ...answer,
    orders: answer.orders.map((order) => ({ ...order, openedAt: order.openedAt.toISOString() })),
  };
}
