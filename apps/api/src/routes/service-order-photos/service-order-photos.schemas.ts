import { z } from '@hono/zod-openapi';

import { IdParamSchema } from '../../lib/shared-schemas.js';
import type { ServiceOrderPhotoView } from '../../services/service-order-photo.service.js';

export const PhotoParamsSchema = IdParamSchema.extend({
  photoId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'photoId', in: 'path' } }),
});

export const UploadPhotoSchema = z.object({
  file: z
    .instanceof(File)
    .openapi({ type: 'string', format: 'binary', description: 'JPEG, PNG or WebP' }),
  caption: z.string().max(200).optional(),
});

const ServiceOrderPhotoSchema = z
  .object({
    id: z.string(),
    contentType: z.string(),
    sizeBytes: z.number().int(),
    caption: z.string().nullable(),
    /** Signed link, valid for a short while; ask for the list again to refresh it. */
    url: z.string(),
    createdAt: z.string().datetime(),
  })
  .openapi('ServiceOrderPhoto');

export const PhotoResponseSchema = z.object({
  success: z.literal(true),
  data: ServiceOrderPhotoSchema,
});

export const PhotoListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(ServiceOrderPhotoSchema),
});

export function toPhotoDto(photo: ServiceOrderPhotoView) {
  return {
    id: photo.id,
    contentType: photo.contentType,
    sizeBytes: photo.sizeBytes,
    caption: photo.caption,
    url: photo.url,
    createdAt: photo.createdAt.toISOString(),
  };
}
