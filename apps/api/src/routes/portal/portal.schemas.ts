import { z } from '@hono/zod-openapi';

import type {
  PortalOrder,
  PortalOverview,
  PortalRepair,
  PortalVehicle,
  PortalVehicleDetail,
} from '../../domain/portal.js';
import { CalendarDateSchema } from '../../lib/shared-schemas.js';
import type { PortalSessionToken } from '../../services/portal-access.service.js';
import {
  RepairProgressSchema,
  RepairStageStateSchema,
} from '../repair-jobs/repair-jobs.schemas.js';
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
      shop: z.object({ name: z.string(), logoUrl: z.string().nullable() }),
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
  .object({
    token: z.string().min(1).max(200),
    // The link's `src`, for usage metrics. Free text on purpose: a link with an unknown
    // value must still sign the customer in, it is just counted as of unknown origin.
    source: z.string().max(40).optional(),
  })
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

const PortalRepairStatusSchema = z.enum(['active', 'on_hold', 'finished']);

const PortalRepairSchema = z
  .object({
    id: z.string(),
    number: z.number().int(),
    title: z.string(),
    summary: z.string().nullable(),
    status: PortalRepairStatusSchema,
    holdReason: z.string().nullable(),
    estimatedEndDate: CalendarDateSchema.nullable(),
    startedAt: z.string().datetime(),
    finishedAt: z.string().datetime().nullable(),
    currentStageId: z.string().nullable(),
    progress: RepairProgressSchema,
    costs: z.object({ estimated: z.number(), spent: z.number() }).nullable(),
    stages: z.array(
      z.object({
        id: z.string(),
        position: z.number().int(),
        title: z.string(),
        customerNote: z.string().nullable(),
        isExternal: z.boolean(),
        estimatedEndDate: CalendarDateSchema.nullable(),
        state: RepairStageStateSchema,
        order: z
          .object({
            id: z.string(),
            number: z.number().int(),
            finishedAt: z.string().datetime().nullable(),
          })
          .nullable(),
        estimatedAmount: z.number().nullable(),
        spent: z.number().nullable(),
      })
    ),
  })
  .openapi('PortalRepair');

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
    coverPhotoUrl: z.string().nullable(),
    currentOrder: z
      .object({
        id: z.string(),
        number: z.number().int(),
        status: ServiceOrderStatusSchema,
        openedAt: z.string().datetime(),
      })
      .nullable(),
    currentRepair: z
      .object({
        id: z.string(),
        number: z.number().int(),
        title: z.string(),
        status: PortalRepairStatusSchema,
        progress: RepairProgressSchema,
        currentStageId: z.string().nullable(),
        currentStageTitle: z.string().nullable(),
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
      repairs: z.array(PortalRepairSchema),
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

function toPortalRepairDto(repair: PortalRepair) {
  return {
    ...repair,
    startedAt: repair.startedAt.toISOString(),
    finishedAt: repair.finishedAt?.toISOString() ?? null,
    stages: repair.stages.map((stage) => ({
      ...stage,
      order: stage.order
        ? { ...stage.order, finishedAt: stage.order.finishedAt?.toISOString() ?? null }
        : null,
    })),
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

export function toPortalVehicleDetailDto({
  vehicle,
  orders,
  repairs,
  upcoming,
}: PortalVehicleDetail) {
  return {
    vehicle: toPortalVehicleDto(vehicle),
    orders: orders.map(toPortalOrderDto),
    repairs: repairs.map(toPortalRepairDto),
    upcoming,
  };
}
