import { z } from '@hono/zod-openapi';

import { MAX_PHOTOS_PER_VEHICLE } from '../../domain/vehicle-photo.js';
import { IN_SHOP_ORDER_STATUSES, type Vehicle, type VehicleInput } from '../../domain/vehicle.js';
import { ValidationError } from '../../errors.js';
import { PhotoFileSchema } from '../../lib/photo-schemas.js';
import { optionalText, PageQuerySchema, pageSchema, toChanges } from '../../lib/shared-schemas.js';

export const VehicleTypeSchema = z.enum([
  'car',
  'motorcycle',
  'truck',
  'van',
  'bus',
  'machinery',
  'other',
]);
export const UsageUnitSchema = z.enum(['km', 'mi', 'hours']);

const currentYear = new Date().getFullYear();

const QueryCountSchema = z.coerce.number().int().min(0).optional();

/** A switch in the query: `true` turns the filter on; anything else leaves it off. */
const OnlyWhenTrueSchema = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => (value === 'true' ? (true as const) : undefined));

export const VehicleQuerySchema = PageQuerySchema.extend({
  customerId: z.string().optional(),
  type: VehicleTypeSchema.optional(),
  yearMin: QueryCountSchema,
  yearMax: QueryCountSchema,
  odometerMin: QueryCountSchema,
  odometerMax: QueryCountSchema,
  visitedSince: z.coerce
    .date()
    .optional()
    .openapi({ description: 'Only vehicles with an order opened on or after this moment' }),
  idleSince: z.coerce.date().optional().openapi({
    description: 'Only vehicles with no order opened since this moment, cancelled ones aside',
  }),
  inShop: OnlyWhenTrueSchema.openapi({ description: 'Only vehicles at the shop right now' }),
  serviceDue: OnlyWhenTrueSchema.openapi({
    description: 'Only vehicles whose next service is due or overdue (maintenance call list)',
  }),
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
    activity: z
      .object({
        lastVisitAt: z.string().datetime().nullable(),
        openOrder: z
          .object({
            id: z.string(),
            number: z.number().int(),
            status: z.enum(IN_SHOP_ORDER_STATUSES),
          })
          .nullable(),
      })
      .openapi({ description: 'Its last visit and the order it is at the shop for now' }),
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

/**
 * Registering a vehicle sends its photos in the same request, so the vehicle and its photos
 * are saved together. Multipart cannot nest objects, hence the fields as one JSON part.
 */
export const RegisterVehicleFormSchema = z
  .object({
    vehicle: z.string().openapi({ description: 'The CreateVehicle fields, as JSON' }),
    photos: z
      .union([PhotoFileSchema, z.array(PhotoFileSchema)])
      .optional()
      .openapi({
        description: `From 1 to ${String(MAX_PHOTOS_PER_VEHICLE)} photos, each a "photos" part. The first one is the cover`,
      }),
    thumbnails: z
      .union([PhotoFileSchema, z.array(PhotoFileSchema)])
      .optional()
      .openapi({
        description: 'Small JPEG copies, each a "thumbnails" part in the same order as photos',
      }),
  })
  .openapi('RegisterVehicle');

/** The `vehicle` part of the registration form, checked like a JSON body would be. */
export function parseVehicleField(raw: string): z.infer<typeof CreateVehicleSchema> {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new ValidationError('The vehicle part is not valid JSON');
  }
  const parsed = CreateVehicleSchema.safeParse(json);
  if (!parsed.success) {
    throw new ValidationError('Validation failed', parsed.error.issues);
  }
  return parsed.data;
}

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
    activity: {
      lastVisitAt: vehicle.activity.lastVisitAt?.toISOString() ?? null,
      openOrder: vehicle.activity.openOrder,
    },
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

export function toVehicleChanges(body: z.infer<typeof UpdateVehicleSchema>): Partial<VehicleInput> {
  return toChanges(body);
}
