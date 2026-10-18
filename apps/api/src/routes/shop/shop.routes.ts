import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { photoUploadLimit, toPhotoUpload } from '../../lib/create-photo-routes.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { ShopService } from '../../services/shop.service.js';

import {
  ShopLogoParamsSchema,
  ShopResponseSchema,
  UpdateShopSchema,
  UploadShopLogoSchema,
} from './shop.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Shop'];

// Everyone in the shop reads it; what customers are told is the owner's call.
const canConfigure = requireRole('owner');

const shopResponse = {
  content: { 'application/json': { schema: ShopResponseSchema } },
  description: 'The shop',
};

const getShop = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'The signed-in shop and what customers see about it',
  responses: {
    200: shopResponse,
    401: errorResponse('Not signed in'),
  },
});

const updateShop = createRoute({
  method: 'put',
  path: '/',
  tags,
  security,
  middleware: [canConfigure] as const,
  summary: 'Change the name, contact details, map location, currency and timezone of the shop',
  request: {
    body: { content: { 'application/json': { schema: UpdateShopSchema } }, required: true },
  },
  responses: {
    200: shopResponse,
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
  },
});

const uploadLogo = createRoute({
  method: 'post',
  path: '/logo',
  tags,
  security,
  middleware: [canConfigure, photoUploadLimit(1)] as const,
  summary: 'Set the logo shown in the header, the portal and customer emails',
  request: {
    body: {
      content: { 'multipart/form-data': { schema: UploadShopLogoSchema } },
      required: true,
    },
  },
  responses: {
    200: shopResponse,
    403: errorResponse('Role not allowed'),
    413: errorResponse('File too large'),
    415: errorResponse('Not a JPEG, PNG or WebP image'),
    503: errorResponse('Photo storage not configured'),
  },
});

const removeLogo = createRoute({
  method: 'delete',
  path: '/logo',
  tags,
  security,
  middleware: [canConfigure] as const,
  summary: 'Remove the logo; the shop name stands in for it',
  responses: {
    200: shopResponse,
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
    const shop = await shopService.update(c.get('auth').shopId, c.req.valid('json'));
    return c.json({ success: true as const, data: shop }, 200);
  });

  routes.openapi(uploadLogo, async (c) => {
    const { shopId, userId } = c.get('auth');
    const upload = await toPhotoUpload(c.req.valid('form').file, userId);
    const shop = await shopService.setLogo(shopId, upload);
    return c.json({ success: true as const, data: shop }, 200);
  });

  routes.openapi(removeLogo, async (c) => {
    const shop = await shopService.removeLogo(c.get('auth').shopId);
    return c.json({ success: true as const, data: shop }, 200);
  });

  return routes;
}

const getLogoFile = createRoute({
  method: 'get',
  path: '/{shopId}/{fileName}',
  tags,
  summary: "A shop's current logo, public so email clients can load it",
  request: { params: ShopLogoParamsSchema },
  responses: {
    200: {
      content: { 'image/*': { schema: z.string().openapi({ format: 'binary' }) } },
      description: 'The logo',
    },
    404: errorResponse('No such logo'),
  },
});

/**
 * Public: emails are read in clients that carry no session. Each upload gets a new file name,
 * so the file under a name never changes and can be cached for good.
 */
export function createShopLogoRoutes(shopService: ShopService): OpenAPIHono {
  const routes = createApiRouter();

  routes.openapi(getLogoFile, async (c) => {
    const { shopId, fileName } = c.req.valid('param');
    const file = await shopService.getLogoFile(shopId, fileName);
    return c.body(new Uint8Array(file.body), 200, {
      'Content-Type': file.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      // Logos are images only; never let a stored file run as a page.
      'X-Content-Type-Options': 'nosniff',
    });
  });

  return routes;
}
