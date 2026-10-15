import { z } from '@hono/zod-openapi';

import type {
  PortalOrder,
  PortalOverview,
  PortalVehicle,
  PortalVehicleDetail,
} from '../../domain/portal.js';
import type { PortalSessionToken } from '../../services/portal-access.service.js';
import {
  ServiceOrderItemSchema,
  ServiceOrderStatusSchema,
} from '../service-orders/service-orders.schemas.js';
import { ShopSchema } from '../shop/shop.schemas.js';
import { UsageUnitSchema, VehicleTypeSchema } from '../vehicles/vehicles.schemas.js';

export const VehicleCodeParamSchema = z.object({
  code: z
    .string()
    .min(1)
    .max(40)
    .openapi({ param: { name: 'code', in: 'path' }, example: 'K7M2QX9TB4HN' }),
});

export const VehicleCodeSummaryResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      shop: z.object({ name: z.string() }),
      vehicle: z.object({ make: z.string(), model: z.string() }),
      emailOnFile: z.boolean(),
    }),
  })
  .openapi('VehicleCodeSummaryResponse');

export const RequestLinkSchema = z
  .object({
    code: z.string().min(1).max(40),
    email: z.string().trim().email().max(200),
  })
  .openapi('RequestPortalLink');

export const RequestLinkResponseSchema = z
  .object({ success: z.literal(true), data: z.object({ requested: z.literal(true) }) })
  .openapi('RequestPortalLinkResponse');

export const OpenSessionSchema = z
  .object({ token: z.string().min(1).max(200) })
  .openapi('OpenPortalSession');

export const PortalSessionResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({ accessToken: z.string(), expiresAt: z.string().datetime() }),
  })
  .openapi('PortalSessionResponse');

export const SignedOutResponseSchema = z
  .object({ success: z.literal(true), data: z.object({ signedOut: z.literal(true) }) })
  .openapi('PortalSignedOutResponse');

const PortalOrderSchema = z
  .object({
    id: z.string(),
    number: z.number().int(),
    status: ServiceOrderStatusSchema,
    complaint: z.string().nullable(),
    diagnosis: z.string().nullable(),
    odometerIn: z.number().int().nullable(),
    items: z.array(ServiceOrderItemSchema),
    subtotal: z.number(),
    tax: z.number(),
    total: z.number(),
    openedAt: z.string().datetime(),
    finishedAt: z.string().datetime().nullable(),
    deliveredAt: z.string().datetime().nullable(),
  })
  .openapi('PortalOrder');

const PortalVehicleSchema = z
  .object({
    id: z.string(),
    type: VehicleTypeSchema,
    make: z.string(),
    model: z.string(),
    year: z.number().int().nullable(),
    plate: z.string().nullable(),
    usageUnit: UsageUnitSchema,
    currentOdometer: z.number().int(),
    currentOrder: z
      .object({
        id: z.string(),
        number: z.number().int(),
        status: ServiceOrderStatusSchema,
        openedAt: z.string().datetime(),
      })
      .nullable(),
  })
  .openapi('PortalVehicle');

export const PortalOverviewResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      shop: ShopSchema.omit({ timezone: true }),
      customer: z.object({ name: z.string() }),
      vehicles: z.array(PortalVehicleSchema),
    }),
  })
  .openapi('PortalOverviewResponse');

export const PortalVehicleResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      vehicle: PortalVehicleSchema,
      orders: z.array(PortalOrderSchema),
      upcoming: z.array(
        z.object({
          id: z.string(),
          status: z.enum(['overdue', 'due', 'upcoming']),
          serviceType: z.object({ id: z.string(), name: z.string() }),
          dueOdometer: z.number().int().nullable(),
          dueDate: z.string().nullable(),
          distanceLeft: z.number().int().nullable(),
          daysLeft: z.number().int().nullable(),
        })
      ),
    }),
  })
  .openapi('PortalVehicleResponse');

export function toPortalSessionDto({ accessToken, expiresAt }: PortalSessionToken) {
  return { accessToken, expiresAt: expiresAt.toISOString() };
}

function toPortalOrderDto(order: PortalOrder) {
  return {
    ...order,
    openedAt: order.openedAt.toISOString(),
    finishedAt: order.finishedAt?.toISOString() ?? null,
    deliveredAt: order.deliveredAt?.toISOString() ?? null,
  };
}

function toPortalVehicleDto(vehicle: PortalVehicle) {
  const { currentOrder } = vehicle;
  return {
    ...vehicle,
    currentOrder: currentOrder
      ? { ...currentOrder, openedAt: currentOrder.openedAt.toISOString() }
      : null,
  };
}

export function toPortalOverviewDto(overview: PortalOverview) {
  return { ...overview, vehicles: overview.vehicles.map(toPortalVehicleDto) };
}

export function toPortalVehicleDetailDto({ vehicle, orders, upcoming }: PortalVehicleDetail) {
  return {
    vehicle: toPortalVehicleDto(vehicle),
    orders: orders.map(toPortalOrderDto),
    upcoming,
  };
}
