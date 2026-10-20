import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import {
  requireAuth,
  requireModule,
  requireRole,
  type AuthEnv,
} from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { PortalAccessService } from '../../services/portal-access.service.js';
import type { VehicleStickerService } from '../../services/vehicle-sticker.service.js';

const security = [{ bearerAuth: [] }];

// Sending links reaches customers, like editing their contact details: front desk work.
const canShare = requireRole('front_desk');
// The link and the sticker lead to the portal, so they come with it.
const hasPortal = requireModule('portal');

const PortalLinkResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({ url: z.string().url(), expiresAt: z.string().datetime() }),
  })
  .openapi('PortalLinkResponse');

function defineRoutes(authenticated: ReturnType<typeof requireAuth>) {
  const createPortalLink = createRoute({
    method: 'post',
    path: '/customers/{id}/portal-link',
    tags: ['Customers'],
    security,
    middleware: [authenticated, hasPortal, canShare] as const,
    summary: 'A fresh portal link for the customer, to send by WhatsApp',
    request: { params: IdParamSchema },
    responses: {
      201: {
        content: { 'application/json': { schema: PortalLinkResponseSchema } },
        description: 'The link',
      },
      401: errorResponse('Not signed in'),
      403: errorResponse('Role not allowed'),
      404: errorResponse('Customer not found'),
    },
  });

  const getStickerPdf = createRoute({
    method: 'get',
    path: '/vehicles/{id}/portal-sticker.pdf',
    tags: ['Vehicles'],
    security,
    middleware: [authenticated, hasPortal] as const,
    summary: 'The QR sticker that takes the owner to the portal, as a PDF to print',
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/pdf': { schema: z.string().openapi({ format: 'binary' }) } },
        description: 'The PDF',
      },
      401: errorResponse('Not signed in'),
      404: errorResponse('Vehicle not found'),
    },
  });

  return { createPortalLink, getStickerPdf };
}

/** How the shop brings customers into the portal. Mounted at /api, next to their resources. */
export function createPortalSharingRoutes(
  portalAccess: PortalAccessService,
  stickers: VehicleStickerService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  // Auth per route, not use('*'): this router shares /api with every other one.
  const { createPortalLink, getStickerPdf } = defineRoutes(requireAuth(authService));

  routes.openapi(createPortalLink, async (c) => {
    const { url, expiresAt } = await portalAccess.shareLink(
      c.get('auth').shopId,
      c.req.valid('param').id
    );
    return c.json(
      { success: true as const, data: { url, expiresAt: expiresAt.toISOString() } },
      201
    );
  });

  routes.openapi(getStickerPdf, async (c) => {
    const { fileName, content } = await stickers.renderPdf(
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
