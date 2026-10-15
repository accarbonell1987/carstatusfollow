import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { StarterCatalogService } from '../../services/starter-catalog.service.js';

import { StarterCatalogSummaryResponseSchema } from './catalog.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Catalog'];

// Services, prices and plans are the owner's call, like everywhere else in the catalog.
const ownerOnly = requireRole('owner');

const previewStarterCatalog = createRoute({
  method: 'get',
  path: '/starter',
  tags,
  security,
  middleware: [ownerOnly] as const,
  summary: 'Count what loading the suggested catalog would add and what it would skip',
  responses: {
    200: {
      content: { 'application/json': { schema: StarterCatalogSummaryResponseSchema } },
      description: 'What a load would do',
    },
    401: errorResponse('Not signed in'),
    403: errorResponse('Role not allowed'),
  },
});

const applyStarterCatalog = createRoute({
  method: 'post',
  path: '/starter',
  tags,
  security,
  middleware: [ownerOnly] as const,
  summary: 'Load the suggested services, parts and (inactive) plans the shop does not have yet',
  responses: {
    200: {
      content: { 'application/json': { schema: StarterCatalogSummaryResponseSchema } },
      description: 'What was added and what was skipped',
    },
    401: errorResponse('Not signed in'),
    403: errorResponse('Role not allowed'),
  },
});

export function createCatalogRoutes(
  starterCatalogService: StarterCatalogService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  routes.openapi(previewStarterCatalog, async (c) => {
    const summary = await starterCatalogService.preview(c.get('auth').shopId);
    return c.json({ success: true as const, data: summary }, 200);
  });

  routes.openapi(applyStarterCatalog, async (c) => {
    const summary = await starterCatalogService.apply(c.get('auth').shopId);
    return c.json({ success: true as const, data: summary }, 200);
  });

  return routes;
}
