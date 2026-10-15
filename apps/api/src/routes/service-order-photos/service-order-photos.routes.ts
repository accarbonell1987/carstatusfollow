import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';
import { bodyLimit } from 'hono/body-limit';

import { MAX_PHOTO_BYTES } from '../../domain/service-order-photo.js';
import { PhotoTooLargeError } from '../../errors.js';
import { createApiRouter } from '../../lib/create-api-router.js';
import { DeletedResponseSchema, errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { ServiceOrderPhotoService } from '../../services/service-order-photo.service.js';

import {
  PhotoListResponseSchema,
  PhotoParamsSchema,
  PhotoResponseSchema,
  toPhotoDto,
  UploadPhotoSchema,
} from './service-order-photos.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Service order photos'];

// Whoever works on the car takes pictures, mechanics included. Removing them is the front
// desk's call, so a photo that documents damage does not quietly disappear.
const canRemove = requireRole('front_desk');

// Room for the form fields around the largest photo allowed; the service checks the file itself.
const uploadLimit = bodyLimit({
  maxSize: MAX_PHOTO_BYTES + 64 * 1024,
  onError: () => {
    throw new PhotoTooLargeError(MAX_PHOTO_BYTES);
  },
});

function defineRoutes(authenticated: ReturnType<typeof requireAuth>) {
  const listPhotos = createRoute({
    method: 'get',
    path: '/{id}/photos',
    tags,
    security,
    middleware: [authenticated] as const,
    summary: 'List an order photos, oldest first, each with a short-lived link',
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: PhotoListResponseSchema } },
        description: 'The photos',
      },
      404: errorResponse('Order not found'),
      503: errorResponse('Photo storage not configured'),
    },
  });

  const uploadPhoto = createRoute({
    method: 'post',
    path: '/{id}/photos',
    tags,
    security,
    middleware: [authenticated, uploadLimit] as const,
    summary: 'Attach a photo to an order',
    request: {
      params: IdParamSchema,
      body: { content: { 'multipart/form-data': { schema: UploadPhotoSchema } }, required: true },
    },
    responses: {
      201: {
        content: { 'application/json': { schema: PhotoResponseSchema } },
        description: 'Stored',
      },
      400: errorResponse('Validation error'),
      404: errorResponse('Order not found'),
      409: errorResponse('The order has as many photos as it can'),
      413: errorResponse('File too large'),
      415: errorResponse('Not a JPEG, PNG or WebP image'),
      503: errorResponse('Photo storage not configured'),
    },
  });

  const deletePhoto = createRoute({
    method: 'delete',
    path: '/{id}/photos/{photoId}',
    tags,
    security,
    middleware: [authenticated, canRemove] as const,
    summary: 'Remove a photo and its file',
    request: { params: PhotoParamsSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: DeletedResponseSchema } },
        description: 'Deleted',
      },
      403: errorResponse('Role not allowed'),
      404: errorResponse('Not found'),
    },
  });

  return { listPhotos, uploadPhoto, deletePhoto };
}

/**
 * Mounted next to the order routes, under the same /api/service-orders prefix. Auth is per
 * route rather than `use('*')`, which would run again on every order route of that prefix.
 */
export function createServiceOrderPhotoRoutes(
  photoService: ServiceOrderPhotoService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  const { listPhotos, uploadPhoto, deletePhoto } = defineRoutes(requireAuth(authService));

  routes.openapi(listPhotos, async (c) => {
    const photos = await photoService.list(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: photos.map(toPhotoDto) }, 200);
  });

  routes.openapi(uploadPhoto, async (c) => {
    const { shopId, userId } = c.get('auth');
    const { file, caption } = c.req.valid('form');
    const photo = await photoService.add(shopId, c.req.valid('param').id, {
      body: new Uint8Array(await file.arrayBuffer()),
      contentType: file.type,
      caption: caption ?? null,
      uploadedById: userId,
    });
    return c.json({ success: true as const, data: toPhotoDto(photo) }, 201);
  });

  routes.openapi(deletePhoto, async (c) => {
    const { id, photoId } = c.req.valid('param');
    await photoService.remove(c.get('auth').shopId, id, photoId);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  return routes;
}
