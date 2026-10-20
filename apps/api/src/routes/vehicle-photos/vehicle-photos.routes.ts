import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { createPhotoRoutes } from '../../lib/create-photo-routes.js';
import { PhotoParamsSchema } from '../../lib/photo-schemas.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { VehiclePhotoService } from '../../services/vehicle-photo.service.js';

const tags = ['Vehicle photos'];
const security = [{ bearerAuth: [] }];

// Picking the cover is part of keeping the vehicle's record, like editing it.
const canWrite = requireRole('front_desk');

/** Most lists show one page of 20 to 100 rows; more ids than this is not a screen. */
const MAX_COVER_IDS = 100;

const CoverResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ photoId: z.string() }),
});

const CoverQuerySchema = z.object({
  ids: z
    .string()
    .max(MAX_COVER_IDS * 40)
    .transform((raw) =>
      raw
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
    )
    .pipe(z.array(z.string()).max(MAX_COVER_IDS))
    .openapi({ description: 'Vehicle ids, comma separated', example: 'veh_1,veh_2' }),
});

const CoverListResponseSchema = z.object({
  success: z.literal(true),
  data: z.record(z.string(), z.string()).openapi({
    description: 'Short-lived link to each cover, by vehicle id; without photos, absent',
  }),
});

/** Photos of the vehicle itself, under /api/vehicles/{id}/photos, and the pick of its cover. */
export function createVehiclePhotoRoutes(
  photoService: VehiclePhotoService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createPhotoRoutes(photoService, authService, {
    tag: 'Vehicle photos',
    owner: 'vehicle',
    removeConflict: 'It is the last photo of the vehicle (LAST_VEHICLE_PHOTO)',
  });

  const setCover = createRoute({
    method: 'put',
    path: '/{id}/photos/{photoId}/cover',
    tags,
    security,
    middleware: [requireAuth(authService), canWrite] as const,
    summary: 'Make a photo the cover of its vehicle',
    request: { params: PhotoParamsSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: CoverResponseSchema } },
        description: 'The new cover',
      },
      403: errorResponse('Role not allowed'),
      404: errorResponse('Not found'),
    },
  });

  routes.openapi(setCover, async (c) => {
    const { id, photoId } = c.req.valid('param');
    await photoService.setCover(c.get('auth').shopId, id, photoId);
    return c.json({ success: true as const, data: { photoId } }, 200);
  });

  return routes;
}

/**
 * The cover of several vehicles at once, under /api/vehicle-covers, so a list of orders or
 * repairs shows each vehicle's picture without asking once per row.
 */
export function createVehicleCoverRoutes(
  photoService: VehiclePhotoService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  routes.use('*', requireAuth(authService));

  const listCovers = createRoute({
    method: 'get',
    path: '/',
    tags,
    security,
    summary: 'The cover photo link of each vehicle asked for',
    request: { query: CoverQuerySchema },
    responses: {
      200: {
        content: { 'application/json': { schema: CoverListResponseSchema } },
        description: 'Links by vehicle id',
      },
      400: errorResponse('Validation error'),
    },
  });

  routes.openapi(listCovers, async (c) => {
    const urls = await photoService.coverUrls(c.get('auth').shopId, c.req.valid('query').ids);
    return c.json({ success: true as const, data: Object.fromEntries(urls) }, 200);
  });

  return routes;
}
