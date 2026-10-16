import { z } from '@hono/zod-openapi';

import { MAX_REPAIR_STAGES } from '../../domain/repair-job.js';
import type { RepairTemplate } from '../../domain/repair-template.js';
import { optionalText, pageSchema, PriceSchema } from '../../lib/shared-schemas.js';

const RepairTemplateStageSchema = z.object({
  title: z.string(),
  customerNote: z.string().nullable(),
  isExternal: z.boolean(),
  estimatedAmount: z.number().nullable(),
});

export const RepairTemplateSchema = z
  .object({
    id: z.string(),
    name: z.string().openapi({ example: 'Cigüeñal fundido' }),
    summary: z.string().nullable(),
    stages: z.array(RepairTemplateStageSchema),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('RepairTemplate');

const StageFieldsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  customerNote: optionalText(2000),
  isExternal: z.boolean().optional(),
  estimatedAmount: PriceSchema.nullable().optional(),
});

const TemplateFieldsSchema = z.object({
  name: z.string().trim().min(1).max(200),
  summary: optionalText(2000),
  stages: z.array(StageFieldsSchema).min(1).max(MAX_REPAIR_STAGES),
});

export const CreateRepairTemplateSchema = TemplateFieldsSchema.openapi('CreateRepairTemplate');

export const UpdateRepairTemplateSchema =
  TemplateFieldsSchema.partial().openapi('UpdateRepairTemplate');

export const RepairTemplateResponseSchema = z
  .object({ success: z.literal(true), data: RepairTemplateSchema })
  .openapi('RepairTemplateResponse');

export const RepairTemplatePageResponseSchema = z
  .object({ success: z.literal(true), data: pageSchema(RepairTemplateSchema) })
  .openapi('RepairTemplatePageResponse');

export function toRepairTemplateDto(
  template: RepairTemplate
): z.infer<typeof RepairTemplateSchema> {
  return {
    ...template,
    createdAt: template.createdAt.toISOString(),
    updatedAt: template.updatedAt.toISOString(),
  };
}
