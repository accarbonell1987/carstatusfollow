import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { DashboardService } from '../../services/dashboard.service.js';

// Runtime response schema keeps OpenAPI aware of the authenticated summary resource.
const vehicle = z.object({
  id: z.string(),
  make: z.string(),
  model: z.string(),
  plate: z.string().nullable(),
});
const customer = z.object({ id: z.string(), name: z.string() });
const stats = z.object({
  weeks: z.array(
    z.object({
      weekStart: z.string(),
      opened: z.number(),
      delivered: z.number(),
      revenue: z.number().nullable(),
    })
  ),
  workload: z.array(
    z.object({
      bucket: z.enum(['0-2', '3-7', '8-14', '15+']),
      inProgress: z.number(),
      waitingParts: z.number(),
    })
  ),
  agenda: z
    .array(z.object({ date: z.string(), morning: z.number(), afternoon: z.number() }))
    .nullable(),
  maintenance: z.object({ overdue: z.number(), due: z.number(), upcoming: z.number() }).nullable(),
  mix: z.object({ labor: z.number(), parts: z.number() }).nullable(),
});
const summary = z.object({
  generatedAt: z.string(),
  today: z.string(),
  timezone: z.string(),
  stats,
  counts: z.object({
    openOrders: z.number(),
    inProgressOrders: z.number(),
    waitingPartsOrders: z.number(),
    readyForDeliveryOrders: z.number(),
    todayAppointments: z.number(),
    pendingRequests: z.number(),
  }),
  attention: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['repair', 'order', 'appointment']),
      title: z.string(),
      description: z.string().nullable(),
      vehicle,
      customer,
      reason: z.enum([
        'overdue_repair',
        'paused_repair',
        'waiting_parts',
        'pending_request',
        'oldest_order',
      ]),
      openedAt: z.string().nullable(),
      estimatedEndDate: z.string().nullable(),
    })
  ),
  appointments: z.array(
    z.object({
      id: z.string(),
      scheduledAt: z.string(),
      vehicle,
      customer,
      reason: z.string().nullable(),
      serviceTypeName: z.string().nullable(),
    })
  ),
  repairs: z.array(
    z.object({
      id: z.string(),
      number: z.number(),
      title: z.string(),
      status: z.enum(['active', 'on_hold']),
      vehicle,
      progress: z.object({ done: z.number(), total: z.number(), percent: z.number() }),
      currentStageTitle: z.string().nullable(),
      estimatedEndDate: z.string().nullable(),
      holdReason: z.string().nullable(),
    })
  ),
});
const getDashboard = createRoute({
  method: 'get',
  path: '/',
  tags: ['Dashboard'],
  security: [{ bearerAuth: [] }],
  summary: 'Shop operations overview',
  responses: {
    200: {
      content: {
        'application/json': { schema: z.object({ success: z.literal(true), data: summary }) },
      },
      description: 'Operational summary',
    },
    401: errorResponse('Not signed in'),
  },
});

export function createDashboardRoutes(
  dashboardService: DashboardService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  routes.use('*', requireAuth(authService));
  routes.openapi(getDashboard, async (context) => {
    const { shopId, role, modules } = context.get('auth');
    return context.json(
      { success: true as const, data: await dashboardService.getSummary(shopId, role, modules) },
      200
    );
  });
  return routes;
}
