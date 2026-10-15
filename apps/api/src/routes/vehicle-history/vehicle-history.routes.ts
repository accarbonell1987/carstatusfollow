import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { VehicleHistoryService } from '../../services/vehicle-history.service.js';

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
  return { getHistoryPdf };
}

export function createVehicleHistoryRoutes(
  historyService: VehicleHistoryService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  // Auth per route, not use('*'): this router shares /api/vehicles with the vehicle routes.
  const { getHistoryPdf } = defineRoutes(requireAuth(authService));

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
