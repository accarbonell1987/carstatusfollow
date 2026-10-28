import { z } from '@hono/zod-openapi';

import type { MaintenanceDue, MaintenanceSettings } from '../../domain/maintenance.js';
import type { VehiclePlan } from '../../domain/vehicle-maintenance-plan.js';
import { CalendarDateSchema, pageSchema } from '../../lib/shared-schemas.js';
import { UsageUnitSchema, VehicleTypeSchema } from '../vehicles/vehicles.schemas.js';

const DueStatusSchema = z.enum(['overdue', 'due', 'upcoming']);

export const MaintenanceDueQuerySchema = z.object({
  view: z
    .enum(['attention', 'upcoming', 'snoozed', 'all'])
    .default('attention')
    .openapi({ description: 'attention: overdue and due, not postponed. The call list.' }),
  vehicleId: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const MaintenanceDueSchema = z
  .object({
    id: z.string(),
    status: DueStatusSchema,
    vehicle: z.object({
      id: z.string(),
      make: z.string(),
      model: z.string(),
      plate: z.string().nullable(),
      usageUnit: UsageUnitSchema,
      currentOdometer: z.number().int(),
    }),
    customer: z.object({
      id: z.string(),
      name: z.string(),
      phone: z.string().nullable(),
      notifyOptIn: z.boolean(),
    }),
    serviceType: z.object({ id: z.string(), name: z.string() }),
    ruleId: z.string().nullable(),
    lastDoneAt: z.string().datetime().nullable(),
    lastDoneOdometer: z.number().int().nullable(),
    dueOdometer: z.number().int().nullable(),
    dueDate: z.string().nullable(),
    distanceLeft: z.number().int().nullable(),
    daysLeft: z.number().int().nullable(),
    snoozed: z.boolean(),
    snoozedUntil: z.string().nullable(),
  })
  .openapi('MaintenanceDue');

export const SnoozeMaintenanceDueSchema = z
  .object({
    until: CalendarDateSchema.nullable().openapi({
      description: 'A later day in the shop calendar; null brings the reminder back now',
    }),
  })
  .openapi('SnoozeMaintenanceDue');

export const MaintenanceDueResponseSchema = z
  .object({ success: z.literal(true), data: MaintenanceDueSchema })
  .openapi('MaintenanceDueResponse');

export const MaintenanceDuePageResponseSchema = z
  .object({ success: z.literal(true), data: pageSchema(MaintenanceDueSchema) })
  .openapi('MaintenanceDuePageResponse');

export const MaintenanceSettingsSchema = z
  .object({
    timezone: z.string(),
    reminderDistanceWindow: z.number().int(),
    reminderDaysWindow: z.number().int(),
  })
  .openapi('MaintenanceSettings');

export const UpdateMaintenanceSettingsSchema = z
  .object({
    reminderDistanceWindow: z.number().int().min(0).max(100_000),
    reminderDaysWindow: z.number().int().min(0).max(365),
  })
  .openapi('UpdateMaintenanceSettings');

export const MaintenanceSettingsResponseSchema = z
  .object({ success: z.literal(true), data: MaintenanceSettingsSchema })
  .openapi('MaintenanceSettingsResponse');

export function toMaintenanceDueDto(due: MaintenanceDue): z.infer<typeof MaintenanceDueSchema> {
  return { ...due, lastDoneAt: due.lastDoneAt?.toISOString() ?? null };
}

export function toMaintenanceSettingsDto(
  settings: MaintenanceSettings
): z.infer<typeof MaintenanceSettingsSchema> {
  return settings;
}

// ─── One vehicle's plan ────────────────────────────────

export const VehicleServiceParamSchema = z.object({
  vehicleId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'vehicleId', in: 'path' } }),
  serviceTypeId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'serviceTypeId', in: 'path' } }),
});

export const VehicleParamSchema = VehicleServiceParamSchema.pick({ vehicleId: true });

const LastDoneSchema = z
  .object({
    on: CalendarDateSchema,
    odometer: z.number().int().min(0).nullable(),
  })
  .nullable()
  .openapi({
    description: 'When the service was last done; null when nobody knows, so it is due today',
  });

export const SaveVehicleServiceSchema = z
  .object({
    everyDistance: z.number().int().positive().max(1_000_000).nullable(),
    everyMonths: z.number().int().positive().max(240).nullable(),
    lastDone: LastDoneSchema.optional().openapi({
      description: 'Left out: the reminder the vehicle has stays as it is',
    }),
  })
  .openapi('SaveVehicleService');

export const RecordLastDoneSchema = z
  .object({ lastDone: LastDoneSchema })
  .openapi('RecordLastDone');

const ServiceTypeRefSchema = z.object({ id: z.string(), name: z.string() });

export const VehiclePlanSchema = z
  .object({
    items: z.array(
      z.object({
        serviceType: ServiceTypeRefSchema,
        rule: z
          .object({
            id: z.string(),
            scope: z.enum(['vehicle', 'vehicleType', 'shop']),
            vehicleType: VehicleTypeSchema.nullable(),
            everyDistance: z.number().int().nullable(),
            everyMonths: z.number().int().nullable(),
          })
          .nullable(),
        due: MaintenanceDueSchema.nullable(),
      })
    ),
    excluded: z.array(z.object({ serviceType: ServiceTypeRefSchema, ruleId: z.string() })),
  })
  .openapi('VehiclePlan');

export const VehiclePlanResponseSchema = z
  .object({ success: z.literal(true), data: VehiclePlanSchema })
  .openapi('VehiclePlanResponse');

export function toVehiclePlanDto(plan: VehiclePlan): z.infer<typeof VehiclePlanSchema> {
  return {
    ...plan,
    items: plan.items.map((item) => ({
      ...item,
      due: item.due ? toMaintenanceDueDto(item.due) : null,
    })),
  };
}
