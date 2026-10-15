import { z } from '@hono/zod-openapi';

import type { MaintenanceDue, MaintenanceSettings } from '../../domain/maintenance.js';
import { pageSchema } from '../../lib/shared-schemas.js';
import { UsageUnitSchema } from '../vehicles/vehicles.schemas.js';

/** A real calendar day: "2026-02-30" matches the pattern but is rejected. */
const CalendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => new Date(`${value}T00:00:00Z`).toISOString().startsWith(value), {
    message: 'Not a valid date',
  })
  .openapi({ example: '2026-11-15' });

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
    lastDoneAt: z.string().datetime(),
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
  return { ...due, lastDoneAt: due.lastDoneAt.toISOString() };
}

export function toMaintenanceSettingsDto(
  settings: MaintenanceSettings
): z.infer<typeof MaintenanceSettingsSchema> {
  return settings;
}
