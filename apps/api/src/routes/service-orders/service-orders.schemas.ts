import { z } from '@hono/zod-openapi';

import type {
  ServiceOrder,
  ServiceOrderStatusChange,
  ServiceOrderSummary,
} from '../../domain/service-order.js';
import {
  IdParamSchema,
  optionalText,
  PageQuerySchema,
  pageSchema,
  PriceSchema,
} from '../../lib/shared-schemas.js';
import { IntakeInputSchema } from '../service-order-intakes/service-order-intakes.schemas.js';

export const ServiceOrderStatusSchema = z.enum([
  'received',
  'in_progress',
  'waiting_parts',
  'finished',
  'delivered',
  'cancelled',
]);

const ItemKindSchema = z.enum(['labor', 'part']);

const OdometerSchema = z.number().int().min(0).max(99_999_999).nullable();

const QuantitySchema = z
  .number()
  .positive()
  .max(99_999)
  .transform((value) => Math.round(value * 100) / 100);

export const ServiceOrderQuerySchema = PageQuerySchema.extend({
  status: ServiceOrderStatusSchema.optional(),
  vehicleId: z.string().optional(),
  customerId: z.string().optional(),
});

export const ItemParamsSchema = IdParamSchema.extend({
  itemId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'itemId', in: 'path' } }),
});

const ServiceOrderSummarySchema = z
  .object({
    id: z.string(),
    number: z.number().int().openapi({ example: 128 }),
    status: ServiceOrderStatusSchema,
    vehicle: z.object({
      id: z.string(),
      make: z.string(),
      model: z.string(),
      plate: z.string().nullable(),
    }),
    customer: z.object({ id: z.string(), name: z.string(), phone: z.string().nullable() }),
    complaint: z.string().nullable(),
    total: z.number(),
    openedAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('ServiceOrderSummary');

export const ServiceOrderItemSchema = z
  .object({
    id: z.string(),
    kind: ItemKindSchema,
    serviceTypeId: z.string().nullable(),
    partId: z.string().nullable(),
    description: z.string(),
    quantity: z.number(),
    unitPrice: z.number(),
    lineTotal: z.number(),
  })
  .openapi('ServiceOrderItem');

export const ServiceOrderSchema = ServiceOrderSummarySchema.extend({
  notifyCustomer: z.boolean(),
  odometerIn: z.number().int().nullable(),
  diagnosis: z.string().nullable(),
  notes: z.string().nullable(),
  subtotal: z.number(),
  tax: z.number(),
  finishedAt: z.string().datetime().nullable(),
  deliveredAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  items: z.array(ServiceOrderItemSchema),
}).openapi('ServiceOrder');

export const OpenServiceOrderSchema = z
  .object({
    vehicleId: z.string().min(1),
    notifyCustomer: z.boolean().optional(),
    odometerIn: OdometerSchema.optional(),
    complaint: optionalText(2000),
    notes: optionalText(2000),
    intake: IntakeInputSchema.optional(),
    intakeDraftId: z
      .string()
      .min(1)
      .optional()
      .openapi({ description: "The assistant's draft it opens from, used once" }),
  })
  .openapi('OpenServiceOrder');

export const UpdateServiceOrderSchema = z
  .object({
    notifyCustomer: z.boolean(),
    odometerIn: OdometerSchema,
    complaint: optionalText(2000),
    diagnosis: optionalText(4000),
    notes: optionalText(2000),
    tax: PriceSchema,
  })
  .partial()
  .openapi('UpdateServiceOrder');

export const ChangeStatusSchema = z
  .object({ status: ServiceOrderStatusSchema })
  .openapi('ChangeServiceOrderStatus');

export const AddItemSchema = z
  .object({
    kind: ItemKindSchema,
    serviceTypeId: z.string().nullable().optional(),
    partId: z.string().nullable().optional(),
    description: optionalText(300),
    quantity: QuantitySchema.default(1),
    unitPrice: PriceSchema.optional(),
  })
  .openapi('AddServiceOrderItem');

export const UpdateItemSchema = z
  .object({
    description: z.string().trim().min(1).max(300),
    quantity: QuantitySchema,
    unitPrice: PriceSchema,
  })
  .partial()
  .openapi('UpdateServiceOrderItem');

const StatusChangeSchema = z
  .object({
    from: ServiceOrderStatusSchema.nullable().openapi({
      description: 'Null on the first entry: the order was just opened',
    }),
    to: ServiceOrderStatusSchema,
    changedBy: z.object({ id: z.string(), name: z.string() }).nullable(),
    at: z.string().datetime(),
  })
  .openapi('ServiceOrderStatusChange');

export const StatusHistoryResponseSchema = z
  .object({ success: z.literal(true), data: z.array(StatusChangeSchema) })
  .openapi('ServiceOrderStatusHistoryResponse');

export const ServiceOrderResponseSchema = z
  .object({ success: z.literal(true), data: ServiceOrderSchema })
  .openapi('ServiceOrderResponse');

export const ServiceOrderPageResponseSchema = z
  .object({ success: z.literal(true), data: pageSchema(ServiceOrderSummarySchema) })
  .openapi('ServiceOrderPageResponse');

export function toServiceOrderSummaryDto(
  order: ServiceOrderSummary
): z.infer<typeof ServiceOrderSummarySchema> {
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    vehicle: order.vehicle,
    customer: order.customer,
    complaint: order.complaint,
    total: order.total,
    openedAt: order.openedAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export function toStatusChangeDto(
  change: ServiceOrderStatusChange
): z.infer<typeof StatusChangeSchema> {
  return {
    from: change.from,
    to: change.to,
    changedBy: change.changedBy,
    at: change.at.toISOString(),
  };
}

export function toServiceOrderDto(order: ServiceOrder): z.infer<typeof ServiceOrderSchema> {
  return {
    ...toServiceOrderSummaryDto(order),
    notifyCustomer: order.notifyCustomer,
    odometerIn: order.odometerIn,
    diagnosis: order.diagnosis,
    notes: order.notes,
    subtotal: order.subtotal,
    tax: order.tax,
    finishedAt: order.finishedAt?.toISOString() ?? null,
    deliveredAt: order.deliveredAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
    items: order.items,
  };
}
