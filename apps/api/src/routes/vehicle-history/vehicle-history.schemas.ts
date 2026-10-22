import { z } from '@hono/zod-openapi';

import type { VehicleTimeline } from '../../domain/vehicle-timeline.js';
import { MaintenanceDueSchema, toMaintenanceDueDto } from '../maintenance/maintenance.schemas.js';
import { RepairJobSchema, toRepairJobDto } from '../repair-jobs/repair-jobs.schemas.js';
import {
  ServiceOrderIntakeSchema,
  toIntakeDto,
} from '../service-order-intakes/service-order-intakes.schemas.js';
import { ServiceOrderSchema, toServiceOrderDto } from '../service-orders/service-orders.schemas.js';

const TimelineOrderSchema = ServiceOrderSchema.extend({
  intake: ServiceOrderIntakeSchema.nullable(),
});

const SupplyUseSchema = z.object({
  partId: z.string().nullable(),
  description: z.string(),
  quantity: z.number(),
  orderCount: z.number().int(),
  spent: z.number(),
  lastUsedAt: z.string().datetime(),
});

const VehicleTimelineSchema = z
  .object({
    orders: z.array(TimelineOrderSchema).openapi({ description: 'Newest first, no cancelled' }),
    repairs: z
      .array(RepairJobSchema)
      .nullable()
      .openapi({ description: 'Null when the plan has no repairs' }),
    upcoming: z
      .array(MaintenanceDueSchema)
      .nullable()
      .openapi({ description: 'Null when the plan has no maintenance reminders' }),
    totals: z.object({
      visitCount: z.number().int(),
      spent: z.number(),
      labor: z.number(),
      parts: z.number(),
      firstVisitAt: z.string().datetime().nullable(),
      lastVisitAt: z.string().datetime().nullable(),
    }),
    supplies: z
      .array(SupplyUseSchema)
      .openapi({ description: 'Parts of finished orders, most used first' }),
  })
  .openapi('VehicleTimeline');

export const VehicleTimelineResponseSchema = z
  .object({ success: z.literal(true), data: VehicleTimelineSchema })
  .openapi('VehicleTimelineResponse');

export function toVehicleTimelineDto(
  timeline: VehicleTimeline
): z.infer<typeof VehicleTimelineSchema> {
  const { totals } = timeline;
  return {
    orders: timeline.orders.map((order) => ({
      ...toServiceOrderDto(order),
      intake: toIntakeDto(order.intake),
    })),
    repairs: timeline.repairs?.map(toRepairJobDto) ?? null,
    upcoming: timeline.upcoming?.map(toMaintenanceDueDto) ?? null,
    totals: {
      ...totals,
      firstVisitAt: totals.firstVisitAt?.toISOString() ?? null,
      lastVisitAt: totals.lastVisitAt?.toISOString() ?? null,
    },
    supplies: timeline.supplies.map((supply) => ({
      ...supply,
      lastUsedAt: supply.lastUsedAt.toISOString(),
    })),
  };
}
