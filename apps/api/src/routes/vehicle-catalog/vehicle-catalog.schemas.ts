import { z } from '@hono/zod-openapi';

import type { SuggestionQuery } from '../../services/vehicle-catalog.service.js';
import { VehicleTypeSchema } from '../vehicles/vehicles.schemas.js';

export const MakeSuggestionQuerySchema = z.object({
  type: VehicleTypeSchema.optional().openapi({ example: 'car' }),
  q: z.string().trim().max(100).optional().openapi({ example: 'toy' }),
});

export const ModelSuggestionQuerySchema = MakeSuggestionQuerySchema.extend({
  make: z.string().trim().min(1).max(100).openapi({ example: 'Toyota' }),
});

export const SuggestionsResponseSchema = z
  .object({ success: z.literal(true), data: z.array(z.string()) })
  .openapi('VehicleCatalogSuggestions');

/** "" is what an empty input sends; it means no search, not "names containing nothing". */
export function toSuggestionQuery({
  type,
  q,
}: z.infer<typeof MakeSuggestionQuerySchema>): SuggestionQuery {
  return { vehicleType: type, search: q === '' ? undefined : q };
}
