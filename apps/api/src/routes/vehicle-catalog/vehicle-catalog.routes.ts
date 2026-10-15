import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { VehicleCatalogService } from '../../services/vehicle-catalog.service.js';

import {
  MakeSuggestionQuerySchema,
  ModelSuggestionQuerySchema,
  SuggestionsResponseSchema,
  toSuggestionQuery,
} from './vehicle-catalog.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Vehicle catalog'];

const listMakes = createRoute({
  method: 'get',
  path: '/makes',
  tags,
  security,
  summary: "Make suggestions: the catalog plus the shop's own vehicles, at most 50",
  request: { query: MakeSuggestionQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: SuggestionsResponseSchema } },
      description: 'Make names, those starting with the search first',
    },
    400: errorResponse('Validation error'),
    401: errorResponse('Not signed in'),
  },
});

const listModels = createRoute({
  method: 'get',
  path: '/models',
  tags,
  security,
  summary: "Model suggestions for a make: the catalog plus the shop's own vehicles, at most 50",
  request: { query: ModelSuggestionQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: SuggestionsResponseSchema } },
      description: 'Model names, those starting with the search first',
    },
    400: errorResponse('Validation error'),
    401: errorResponse('Not signed in'),
  },
});

/** Any signed-in staff member registers vehicles, so any of them reads the suggestions. */
export function createVehicleCatalogRoutes(
  catalogService: VehicleCatalogService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  routes.openapi(listMakes, async (c) => {
    const makes = await catalogService.suggestMakes(
      c.get('auth').shopId,
      toSuggestionQuery(c.req.valid('query'))
    );
    return c.json({ success: true as const, data: makes }, 200);
  });

  routes.openapi(listModels, async (c) => {
    const query = c.req.valid('query');
    const models = await catalogService.suggestModels(
      c.get('auth').shopId,
      query.make,
      toSuggestionQuery(query)
    );
    return c.json({ success: true as const, data: models }, 200);
  });

  return routes;
}
