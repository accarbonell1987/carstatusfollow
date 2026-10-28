import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { PlanUsageService } from '../../services/plan-usage.service.js';

const PlanAllowanceSchema = z
  .object({
    used: z.number().int(),
    limit: z.number().int().nullable(),
    resetsOn: z.string().openapi({ example: '2026-11-01' }),
  })
  .openapi('PlanAllowance');

const getUsage = createRoute({
  method: 'get',
  path: '/usage',
  tags: ['Plan'],
  security: [{ bearerAuth: [] }],
  summary: "How much of its plan's monthly caps the shop used",
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            success: z.literal(true),
            data: z.object({ orders: PlanAllowanceSchema }),
          }),
        },
      },
      description: 'The month so far; a null limit means the plan does not cap it',
    },
    401: errorResponse('Not signed in'),
  },
});

/** Every role reads it: whoever opens orders is the one who runs into the cap. */
export function createPlanRoutes(
  planUsageService: PlanUsageService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  routes.use('*', requireAuth(authService));

  routes.openapi(getUsage, async (c) => {
    const orders = await planUsageService.orders(c.get('auth').shopId);
    return c.json({ success: true as const, data: { orders } }, 200);
  });

  return routes;
}
