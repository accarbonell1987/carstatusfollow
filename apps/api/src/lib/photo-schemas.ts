import { z } from '@hono/zod-openapi';

import { PHOTO_SLOTS } from '../domain/photo.js';
import { DAMAGE_ZONES } from '../domain/service-order-intake.js';
import type { PhotoView } from '../services/photo-files.js';

import { IdParamSchema } from './shared-schemas.js';

export const PhotoParamsSchema = IdParamSchema.extend({
  photoId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'photoId', in: 'path' } }),
});

export const PhotoFileSchema = z
  .instanceof(File)
  .openapi({ type: 'string', format: 'binary', description: 'JPEG, PNG or WebP' });

export const UploadPhotoSchema = z.object({
  file: PhotoFileSchema,
  caption: z.string().max(200).optional(),
  slot: z.enum(PHOTO_SLOTS).optional().openapi({
    description: 'The suggested shot this photo covers; order photos only',
  }),
  zone: z.enum(DAMAGE_ZONES).optional().openapi({
    description: 'The part of the vehicle this photo shows; order photos only',
  }),
  thumbnail: PhotoFileSchema.optional().openapi({
    description: 'A small JPEG copy that grids and lists show',
  }),
});

/** The same shape for order and vehicle photos, so the web reads both with one type. */
export const PhotoSchema = z
  .object({
    id: z.string(),
    contentType: z.string(),
    sizeBytes: z.number().int(),
    caption: z.string().nullable(),
    /** The vehicle's cover; always false for order photos. */
    isCover: z.boolean(),
    /** The suggested shot it covers; always null for vehicle photos. */
    slot: z.enum(PHOTO_SLOTS).nullable(),
    /** The part of the vehicle it shows; always null for vehicle photos. */
    zone: z.enum(DAMAGE_ZONES).nullable(),
    /** Signed link, valid for a short while; ask for the list again to refresh it. */
    url: z.string(),
    /** Signed link to the small copy; null for photos uploaded before thumbnails. */
    thumbnailUrl: z.string().nullable(),
    createdAt: z.string().datetime(),
  })
  .openapi('Photo');

export const PhotoResponseSchema = z.object({
  success: z.literal(true),
  data: PhotoSchema,
});

export const PhotoListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(PhotoSchema),
});

export function toPhotoDto(photo: PhotoView) {
  return {
    id: photo.id,
    contentType: photo.contentType,
    sizeBytes: photo.sizeBytes,
    caption: photo.caption,
    isCover: 'isCover' in photo && photo.isCover === true,
    slot: photo.slot ?? null,
    zone: photo.zone ?? null,
    url: photo.url,
    thumbnailUrl: photo.thumbnailUrl,
    createdAt: photo.createdAt.toISOString(),
  };
}

/** A form field that may carry one file or several under the same name. */
export function toFileList(files: File | File[] | undefined): File[] {
  if (files === undefined) {
    return [];
  }
  return Array.isArray(files) ? files : [files];
}
