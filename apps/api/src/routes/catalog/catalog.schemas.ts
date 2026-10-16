import { z } from '@hono/zod-openapi';

const StarterCatalogCountSchema = z
  .object({
    added: z.number().int().openapi({ example: 30 }),
    skipped: z.number().int().openapi({ example: 3 }),
  })
  .openapi('StarterCatalogCount');

export const StarterCatalogSummarySchema = z
  .object({
    serviceTypes: StarterCatalogCountSchema,
    parts: StarterCatalogCountSchema,
    rules: StarterCatalogCountSchema,
    repairTemplates: StarterCatalogCountSchema,
  })
  .openapi('StarterCatalogSummary');

export const StarterCatalogSummaryResponseSchema = z
  .object({ success: z.literal(true), data: StarterCatalogSummarySchema })
  .openapi('StarterCatalogSummaryResponse');
