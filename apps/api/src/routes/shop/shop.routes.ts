import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { ShopService } from '../../services/shop.service.js';

import { ShopResponseSchema, UpdateShopSchema } from './shop.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Shop'];

// Everyone in the shop reads it; what customers are told is the owner's call.
const canConfigure = requireRole('owner');

const getShop = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'The signed-in shop and what customers see about it',
  responses: {
    200: {
      content: { 'application/json': { schema: ShopResponseSchema } },
      description: 'The shop',
    },
    401: errorResponse('Not signed in'),
  },
});

const updateShop = createRoute({
  method: 'put',
  path: '/',
  tags,
  security,
  middleware: [canConfigure] as const,
  summary: 'Change the name, slogan, contact details and map location of the shop',
  request: {
    body: { content: { 'application/json': { schema: UpdateShopSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: ShopResponseSchema } },
      description: 'Updated',
    },
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
  },
});

export function createShopRoutes(
  shopService: ShopService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  routes.openapi(getShop, async (c) => {
    const shop = await shopService.get(c.get('auth').shopId);
    return c.json({ success: true as const, data: shop }, 200);
  });

  routes.openapi(updateShop, async (c) => {
    const shop = await shopService.updateContact(c.get('auth').shopId, c.req.valid('json'));
    return c.json({ success: true as const, data: shop }, 200);
  });

  return routes;
}
