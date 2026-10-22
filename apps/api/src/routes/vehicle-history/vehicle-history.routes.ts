import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { VehicleHistoryService } from '../../services/vehicle-history.service.js';

import { toVehicleTimelineDto, VehicleTimelineResponseSchema } from './vehicle-history.schemas.js';

function defineRoutes(authenticated: ReturnType<typeof requireAuth>) {
  const getHistoryPdf = createRoute({
    method: 'get',
    path: '/{id}/history.pdf',
    tags: ['Vehicles'],
    security: [{ bearerAuth: [] }],
    middleware: [authenticated] as const,
    summary: 'The vehicle service history as a PDF to hand to the customer',
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/pdf': { schema: z.string().openapi({ format: 'binary' }) } },
        description: 'The PDF',
      },
      401: errorResponse('Not signed in'),
      404: errorResponse('Not found'),
    },
  });
  const getTimeline = createRoute({
    method: 'get',
    path: '/{id}/timeline',
    tags: ['Vehicles'],
    security: [{ bearerAuth: [] }],
    middleware: [authenticated] as const,
    summary:
      'Every visit with items and reception record, repairs, reminders, totals and parts used',
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: VehicleTimelineResponseSchema } },
        description: 'The timeline',
      },
      401: errorResponse('Not signed in'),
      404: errorResponse('Not found'),
    },
  });
  return { getHistoryPdf, getTimeline };
}

export function createVehicleHistoryRoutes(
  historyService: VehicleHistoryService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  // Auth per route, not use('*'): this router shares /api/vehicles with the vehicle routes.
  const { getHistoryPdf, getTimeline } = defineRoutes(requireAuth(authService));

  routes.openapi(getTimeline, async (c) => {
    const { shopId, modules } = c.get('auth');
    const timeline = await historyService.timeline(shopId, c.req.valid('param').id, modules);
    return c.json({ success: true as const, data: toVehicleTimelineDto(timeline) }, 200);
  });

  routes.openapi(getHistoryPdf, async (c) => {
    const { fileName, content } = await historyService.renderPdf(
      c.get('auth').shopId,
      c.req.valid('param').id
    );
    return c.body(new Uint8Array(content), 200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName}"`,
    });
  });

  return routes;
}
