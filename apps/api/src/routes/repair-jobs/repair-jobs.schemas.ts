import { z } from '@hono/zod-openapi';

import { MAX_REPAIR_STAGES, type RepairJob } from '../../domain/repair-job.js';
import {
  CalendarDateSchema,
  IdParamSchema,
  optionalText,
  PageQuerySchema,
  pageSchema,
  PriceSchema,
} from '../../lib/shared-schemas.js';
import { ServiceOrderStatusSchema } from '../service-orders/service-orders.schemas.js';

export const RepairJobStatusSchema = z.enum(['active', 'on_hold', 'finished', 'cancelled']);

export const RepairStageStateSchema = z.enum([
  'pending',
  'in_progress',
  'waiting_parts',
  'done',
  'skipped',
]);

export const RepairProgressSchema = z.object({
  done: z.number().int(),
  total: z.number().int(),
  percent: z.number(),
});

const TitleSchema = z.string().trim().min(1).max(200);

export const RepairJobQuerySchema = PageQuerySchema.extend({
  status: z.enum(['active', 'on_hold', 'finished', 'cancelled', 'open']).optional(),
  vehicleId: z.string().optional(),
  serviceOrderId: z.string().optional(),
});

export const StageParamsSchema = IdParamSchema.extend({
  stageId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'stageId', in: 'path' } }),
});

const RepairStageSchema = z
  .object({
    id: z.string(),
    position: z.number().int(),
    title: z.string(),
    customerNote: z.string().nullable(),
    isExternal: z.boolean(),
    estimatedAmount: z.number().nullable(),
    estimatedEndDate: z.string().nullable().openapi({ example: '2026-10-30' }),
    isSkipped: z.boolean(),
    state: RepairStageStateSchema,
    order: z
      .object({
        id: z.string(),
        number: z.number().int(),
        status: ServiceOrderStatusSchema,
        total: z.number(),
        laborTotal: z.number(),
        partsTotal: z.number(),
        openedAt: z.string().datetime(),
        finishedAt: z.string().datetime().nullable(),
      })
      .nullable(),
  })
  .openapi('RepairStage');

export const RepairJobSchema = z
  .object({
    id: z.string(),
    number: z.number().int().openapi({ example: 12 }),
    status: RepairJobStatusSchema,
    vehicle: z.object({
      id: z.string(),
      make: z.string(),
      model: z.string(),
      plate: z.string().nullable(),
    }),
    customer: z.object({ id: z.string(), name: z.string(), phone: z.string().nullable() }),
    title: z.string().openapi({ example: 'Motor: cigüeñal fundido' }),
    summary: z.string().nullable(),
    estimatedEndDate: z.string().nullable(),
    areCostsVisible: z.boolean(),
    holdReason: z.string().nullable(),
    currentStageId: z.string().nullable(),
    progress: RepairProgressSchema,
    costs: z.object({
      estimated: z.number(),
      spent: z.number(),
      labor: z.number(),
      parts: z.number(),
    }),
    startedAt: z.string().datetime(),
    finishedAt: z.string().datetime().nullable(),
    cancelledAt: z.string().datetime().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    stages: z.array(RepairStageSchema),
  })
  .openapi('RepairJob');

const StageFieldsSchema = z.object({
  title: TitleSchema,
  customerNote: optionalText(2000),
  isExternal: z.boolean().optional(),
  estimatedAmount: PriceSchema.nullable().optional(),
  estimatedEndDate: CalendarDateSchema.nullable().optional(),
});

export const AddStageSchema = StageFieldsSchema.openapi('AddRepairStage');

export const UpdateStageSchema = StageFieldsSchema.extend({ isSkipped: z.boolean() })
  .partial()
  .openapi('UpdateRepairStage');

export const OpenRepairJobSchema = z
  .object({
    vehicleId: z.string().min(1),
    title: TitleSchema,
    summary: optionalText(2000),
    estimatedEndDate: CalendarDateSchema.nullable().optional(),
    areCostsVisible: z.boolean().optional(),
    stages: z.array(StageFieldsSchema).min(1).max(MAX_REPAIR_STAGES),
  })
  .openapi('OpenRepairJob');

export const UpdateRepairJobSchema = z
  .object({
    title: TitleSchema,
    summary: optionalText(2000),
    estimatedEndDate: CalendarDateSchema.nullable(),
    areCostsVisible: z.boolean(),
    holdReason: optionalText(300),
    isCancelled: z.boolean(),
  })
  .partial()
  .openapi('UpdateRepairJob');

export const ReorderStagesSchema = z
  .object({ stageIds: z.array(z.string().min(1)).min(1).max(MAX_REPAIR_STAGES) })
  .openapi('ReorderRepairStages');

/** Either links an order opened before, or opens a new one for the stage. */
export const StageOrderSchema = z
  .object({
    serviceOrderId: z.string().min(1).optional(),
    odometerIn: z.number().int().min(0).max(99_999_999).nullable().optional(),
  })
  .openapi('RepairStageOrder');

export const RepairJobResponseSchema = z
  .object({ success: z.literal(true), data: RepairJobSchema })
  .openapi('RepairJobResponse');

export const RepairJobPageResponseSchema = z
  .object({ success: z.literal(true), data: pageSchema(RepairJobSchema) })
  .openapi('RepairJobPageResponse');

export function toRepairJobDto(job: RepairJob): z.infer<typeof RepairJobSchema> {
  return {
    id: job.id,
    number: job.number,
    status: job.status,
    vehicle: job.vehicle,
    customer: job.customer,
    title: job.title,
    summary: job.summary,
    estimatedEndDate: job.estimatedEndDate,
    areCostsVisible: job.areCostsVisible,
    holdReason: job.holdReason,
    currentStageId: job.currentStageId,
    progress: job.progress,
    costs: job.costs,
    startedAt: job.startedAt.toISOString(),
    finishedAt: job.finishedAt?.toISOString() ?? null,
    cancelledAt: job.cancelledAt?.toISOString() ?? null,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
    stages: job.stages.map((stage) => ({
      id: stage.id,
      position: stage.position,
      title: stage.title,
      customerNote: stage.customerNote,
      isExternal: stage.isExternal,
      estimatedAmount: stage.estimatedAmount,
      estimatedEndDate: stage.estimatedEndDate,
      isSkipped: stage.isSkipped,
      state: stage.state,
      order: stage.order
        ? {
            ...stage.order,
            openedAt: stage.order.openedAt.toISOString(),
            finishedAt: stage.order.finishedAt?.toISOString() ?? null,
          }
        : null,
    })),
  };
}
