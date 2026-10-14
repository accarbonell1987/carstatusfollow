import { z } from '@hono/zod-openapi';

import type { Vehicle, VehicleInput } from '../../domain/vehicle.js';
import { optionalText, PageQuerySchema, pageSchema } from '../../lib/shared-schemas.js';

const VehicleTypeSchema = z.enum([
  'car',
  'motorcycle',
  'truck',
  'van',
  'bus',
  'machinery',
  'other',
]);
const UsageUnitSchema = z.enum(['km', 'mi', 'hours']);

const currentYear = new Date().getFullYear();

export const VehicleQuerySchema = PageQuerySchema.extend({
  customerId: z.string().optional(),
});

export const VehicleSchema = z
  .object({
    id: z.string(),
    customerId: z.string(),
    customer: z.object({ id: z.string(), name: z.string(), phone: z.string().nullable() }),
    type: VehicleTypeSchema,
    make: z.string().openapi({ example: 'Toyota' }),
    model: z.string().openapi({ example: 'Hilux' }),
    year: z.number().int().nullable(),
    plate: z.string().nullable().openapi({ example: 'AB123CD' }),
    vin: z.string().nullable(),
    color: z.string().nullable(),
    usageUnit: UsageUnitSchema,
    currentOdometer: z.number().int(),
    notes: z.string().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('Vehicle');

export const CreateVehicleSchema = z
  .object({
    customerId: z.string().min(1),
    type: VehicleTypeSchema.default('car'),
    make: z.string().trim().min(1).max(100),
    model: z.string().trim().min(1).max(100),
    year: z
      .number()
      .int()
      .min(1900)
      .max(currentYear + 1)
      .nullable()
      .optional(),
    plate: optionalText(20),
    vin: optionalText(17),
    color: optionalText(50),
    usageUnit: UsageUnitSchema.default('km'),
    currentOdometer: z.number().int().min(0).max(10_000_000).default(0),
    notes: optionalText(2000),
  })
  .openapi('CreateVehicle');

export const UpdateVehicleSchema = CreateVehicleSchema.partial().openapi('UpdateVehicle');

export const VehicleResponseSchema = z
  .object({ success: z.literal(true), data: VehicleSchema })
  .openapi('VehicleResponse');

export const VehiclePageResponseSchema = z
  .object({ success: z.literal(true), data: pageSchema(VehicleSchema) })
  .openapi('VehiclePageResponse');

export function toVehicleDto(vehicle: Vehicle): z.infer<typeof VehicleSchema> {
  return {
    ...vehicle,
    createdAt: vehicle.createdAt.toISOString(),
    updatedAt: vehicle.updatedAt.toISOString(),
  };
}

export function toVehicleInput(body: z.infer<typeof CreateVehicleSchema>): VehicleInput {
  return {
    customerId: body.customerId,
    type: body.type,
    make: body.make,
    model: body.model,
    year: body.year ?? null,
    plate: body.plate ?? null,
    vin: body.vin ?? null,
    color: body.color ?? null,
    usageUnit: body.usageUnit,
    currentOdometer: body.currentOdometer,
    notes: body.notes ?? null,
  };
}

/** Keeps only the fields the body actually carried, so a partial update leaves the rest. */
export function toVehicleChanges(body: z.infer<typeof UpdateVehicleSchema>): Partial<VehicleInput> {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined));
}
