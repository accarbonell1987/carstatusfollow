import { z } from '@hono/zod-openapi';

import type { MaintenanceRule, MaintenanceRuleInput } from '../../domain/maintenance.js';
import { toChanges } from '../../lib/shared-schemas.js';
import { VehicleTypeSchema } from '../vehicles/vehicles.schemas.js';

/** Up to a million km (or miles, or hours) and up to ten years. */
const EveryDistanceSchema = z.number().int().min(1).max(1_000_000).nullable();
const EveryMonthsSchema = z.number().int().min(1).max(120).nullable();

export const MaintenanceRuleSchema = z
  .object({
    id: z.string(),
    serviceType: z.object({ id: z.string(), name: z.string() }),
    vehicleType: VehicleTypeSchema.nullable(),
    everyDistance: z.number().int().nullable().openapi({ example: 10000 }),
    everyMonths: z.number().int().nullable().openapi({ example: 6 }),
    active: z.boolean(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('MaintenanceRule');

export const CreateMaintenanceRuleSchema = z
  .object({
    serviceTypeId: z.string().min(1),
    vehicleType: VehicleTypeSchema.nullable().default(null),
    everyDistance: EveryDistanceSchema.default(null),
    everyMonths: EveryMonthsSchema.default(null),
    active: z.boolean().default(true),
  })
  .openapi('CreateMaintenanceRule');

export const UpdateMaintenanceRuleSchema = z
  .object({
    serviceTypeId: z.string().min(1),
    vehicleType: VehicleTypeSchema.nullable(),
    everyDistance: EveryDistanceSchema,
    everyMonths: EveryMonthsSchema,
    active: z.boolean(),
  })
  .partial()
  .openapi('UpdateMaintenanceRule');

export const MaintenanceRuleResponseSchema = z
  .object({ success: z.literal(true), data: MaintenanceRuleSchema })
  .openapi('MaintenanceRuleResponse');

export const MaintenanceRuleListResponseSchema = z
  .object({ success: z.literal(true), data: z.array(MaintenanceRuleSchema) })
  .openapi('MaintenanceRuleListResponse');

export function toMaintenanceRuleDto(rule: MaintenanceRule): z.infer<typeof MaintenanceRuleSchema> {
  return {
    ...rule,
    createdAt: rule.createdAt.toISOString(),
    updatedAt: rule.updatedAt.toISOString(),
  };
}

export function toMaintenanceRuleInput(
  body: z.infer<typeof CreateMaintenanceRuleSchema>
): MaintenanceRuleInput {
  return { ...body, vehicleId: null };
}

export function toMaintenanceRuleChanges(
  body: z.infer<typeof UpdateMaintenanceRuleSchema>
): Partial<MaintenanceRuleInput> {
  return toChanges(body);
}
