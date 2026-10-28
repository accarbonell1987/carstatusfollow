import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';
import { bodyLimit } from 'hono/body-limit';

import { MAX_PHOTO_BYTES, type PhotoUpload } from '../domain/photo.js';
import { PhotoTooLargeError } from '../errors.js';
import { requireAuth, requireRole, type AuthEnv } from '../middleware/require-auth.js';
import type { AuthService } from '../services/auth.service.js';
import type { PhotoView } from '../services/photo-files.js';

import { createApiRouter } from './create-api-router.js';
import {
  PhotoListResponseSchema,
  PhotoParamsSchema,
  PhotoResponseSchema,
  toPhotoDto,
  UploadPhotoSchema,
} from './photo-schemas.js';
import { DeletedResponseSchema, errorResponse, IdParamSchema } from './shared-schemas.js';

/** What a photo service offers, whatever the photos belong to. */
export interface PhotoCollection {
  list(shopId: string, ownerId: string): Promise<PhotoView[]>;
  add(shopId: string, ownerId: string, upload: PhotoUpload): Promise<PhotoView>;
  remove(shopId: string, ownerId: string, photoId: string): Promise<void>;
}

export interface PhotoRoutesOptions {
  /** OpenAPI tag. */
  tag: string;
  /** What the photos belong to, as the docs name it: "order", "vehicle". */
  owner: string;
  /** Why removing a photo can be refused, when it can. */
  removeConflict?: string | undefined;
}

/** Room for the form fields around `files` photos of the largest size allowed, plus any other file. */
export function photoUploadLimit(files: number, extraBytes = 0) {
  return bodyLimit({
    maxSize: files * MAX_PHOTO_BYTES + extraBytes + 64 * 1024,
    onError: () => {
      throw new PhotoTooLargeError(MAX_PHOTO_BYTES);
    },
  });
}

// Whoever works on the car takes pictures. Removing them is the front desk's call, so a
// photo that documents damage does not quietly disappear.
const canRemove = requireRole('front_desk');

function defineRoutes(
  authenticated: ReturnType<typeof requireAuth>,
  { tag, owner, removeConflict }: PhotoRoutesOptions
) {
  const tags = [tag];
  const security = [{ bearerAuth: [] }];

  const listPhotos = createRoute({
    method: 'get',
    path: '/{id}/photos',
    tags,
    security,
    middleware: [authenticated] as const,
    summary: `List the photos of a ${owner}, oldest first, each with a short-lived link`,
    request: { params: IdParamSchema },
    responses: {
      200: {
        content: { 'application/json': { schema: PhotoListResponseSchema } },
        description: 'The photos',
      },
      404: errorResponse(`No such ${owner}`),
      503: errorResponse('Photo storage not configured'),
    },
  });

  const uploadPhoto = createRoute({
    method: 'post',
    path: '/{id}/photos',
    tags,
    security,
    // Two files: the photo and, for vehicles, its thumbnail.
    middleware: [authenticated, photoUploadLimit(2)] as const,
    summary: `Attach a photo to a ${owner}`,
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
      404: errorResponse(`No such ${owner}`),
      409: errorResponse(`The ${owner} has as many photos as it can`),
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
      ...(removeConflict ? { 409: errorResponse(removeConflict) } : {}),
    },
  });

  return { listPhotos, uploadPhoto, deletePhoto };
}

/**
 * List, upload and remove photos of one kind of record. Mounted next to that record's routes,
 * under the same prefix. Auth is per route rather than `use('*')`, which would run again on
 * every route of that prefix.
 */
export function createPhotoRoutes(
  photos: PhotoCollection,
  authService: AuthService,
  options: PhotoRoutesOptions
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  const { listPhotos, uploadPhoto, deletePhoto } = defineRoutes(requireAuth(authService), options);

  routes.openapi(listPhotos, async (c) => {
    const list = await photos.list(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: list.map(toPhotoDto) }, 200);
  });

  routes.openapi(uploadPhoto, async (c) => {
    const { shopId, userId } = c.get('auth');
    const { file, caption, slot, zone, thumbnail } = c.req.valid('form');
    const photo = await photos.add(shopId, c.req.valid('param').id, {
      ...(await toPhotoUpload(file, userId, thumbnail)),
      caption: caption ?? null,
      slot: slot ?? null,
      zone: zone ?? null,
    });
    return c.json({ success: true as const, data: toPhotoDto(photo) }, 201);
  });

  routes.openapi(deletePhoto, async (c) => {
    const { id, photoId } = c.req.valid('param');
    await photos.remove(c.get('auth').shopId, id, photoId);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  return routes;
}

/** A received file as the photo services take it. */
export async function toPhotoUpload(
  file: File,
  uploadedById: string,
  thumbnail?: File
): Promise<PhotoUpload> {
  return {
    body: new Uint8Array(await file.arrayBuffer()),
    contentType: file.type,
    caption: null,
    uploadedById,
    ...(thumbnail ? { thumbnail: new Uint8Array(await thumbnail.arrayBuffer()) } : {}),
  };
}
