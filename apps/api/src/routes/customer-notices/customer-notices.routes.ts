import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import {
  requireAuth,
  requireModule,
  requireRole,
  type AuthEnv,
} from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { CustomerNotificationService } from '../../services/customer-notification.service.js';
import type { ServiceOrderService } from '../../services/service-order.service.js';

import {
  CustomerNoticeListResponseSchema,
  CustomerNoticeResponseSchema,
  CustomerNoticeSettingsResponseSchema,
  CustomerNoticeSettingsSchema,
  toCustomerNoticeDto,
  toCustomerNoticeSettingsDto,
} from './customer-notices.schemas.js';

const security = [{ bearerAuth: [] }];

// The owner decides how the shop talks to customers; the advisor sends a notice on request.
const canConfigure = requireRole('owner');
const canSend = requireRole('front_desk');
// Customer emails link to the portal, so they come with it.
const hasPortal = requireModule('portal');

function defineRoutes(authenticated: ReturnType<typeof requireAuth>) {
  const getSettings = createRoute({
    method: 'get',
    path: '/customer-notices/settings',
    tags: ['Customer notices'],
    security,
    middleware: [authenticated, hasPortal] as const,
    summary: 'How the shop emails customers about their orders',
    responses: {
      200: {
        content: { 'application/json': { schema: CustomerNoticeSettingsResponseSchema } },
        description: 'The settings',
      },
      403: errorResponse('Not in the plan'),
    },
  });

  const updateSettings = createRoute({
    method: 'put',
    path: '/customer-notices/settings',
    tags: ['Customer notices'],
    security,
    middleware: [authenticated, hasPortal, canConfigure] as const,
    summary: 'Change how the shop emails customers about their orders',
    request: {
      body: {
        content: { 'application/json': { schema: CustomerNoticeSettingsSchema } },
        required: true,
      },
    },
    responses: {
      200: {
        content: { 'application/json': { schema: CustomerNoticeSettingsResponseSchema } },
        description: 'Updated',
      },
      400: errorResponse('Validation error'),
      403: errorResponse('Role not allowed or not in the plan'),
    },
  });

  const listOrderNotices = createRoute({
    method: 'get',
    path: '/service-orders/{id}/notices',
    tags: ['Service orders'],
    security,
    middleware: [authenticated, hasPortal] as const,
    summary: 'The emails the customer got about this order, newest first',
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: CustomerNoticeListResponseSchema } },
        description: 'The notices',
      },
      404: errorResponse('Order not found'),
    },
  });

  const sendOrderNotice = createRoute({
    method: 'post',
    path: '/service-orders/{id}/notices',
    tags: ['Service orders'],
    security,
    middleware: [authenticated, hasPortal, canSend] as const,
    summary: 'Email the customer where the order stands now, because they asked',
    request: { params: IdParamSchema },
    responses: {
      201: {
        content: { 'application/json': { schema: CustomerNoticeResponseSchema } },
        description: 'Sent',
      },
      403: errorResponse('Role not allowed or not in the plan'),
      404: errorResponse('Order not found'),
      409: errorResponse('No email, notices declined, or no notice for this status'),
    },
  });

  return { getSettings, updateSettings, listOrderNotices, sendOrderNotice };
}

/** Customer notices: the shop's settings and each order's emails. Mounted at /api. */
export function createCustomerNoticeRoutes(
  notifications: CustomerNotificationService,
  orders: ServiceOrderService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  // Auth per route, not use('*'): this router shares /api with every other one.
  const { getSettings, updateSettings, listOrderNotices, sendOrderNotice } = defineRoutes(
    requireAuth(authService)
  );

  routes.openapi(getSettings, async (c) => {
    const settings = await notifications.settings(c.get('auth').shopId);
    return c.json({ success: true as const, data: toCustomerNoticeSettingsDto(settings) }, 200);
  });

  routes.openapi(updateSettings, async (c) => {
    const settings = await notifications.updateSettings(c.get('auth').shopId, c.req.valid('json'));
    return c.json({ success: true as const, data: toCustomerNoticeSettingsDto(settings) }, 200);
  });

  routes.openapi(listOrderNotices, async (c) => {
    const { shopId } = c.get('auth');
    const order = await orders.get(shopId, c.req.valid('param').id);
    const notices = await notifications.listForOrder(shopId, order.id);
    return c.json({ success: true as const, data: notices.map(toCustomerNoticeDto) }, 200);
  });

  routes.openapi(sendOrderNotice, async (c) => {
    const { shopId, userId } = c.get('auth');
    const order = await orders.get(shopId, c.req.valid('param').id);
    const notice = await notifications.sendOrderNoticeNow(shopId, order, userId);
    return c.json({ success: true as const, data: toCustomerNoticeDto(notice) }, 201);
  });

  return routes;
}
