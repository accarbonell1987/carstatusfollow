import { z } from '@hono/zod-openapi';

import { isKnownTimezone, SHOP_CURRENCIES } from '../../domain/shop.js';
import { PhotoFileSchema } from '../../lib/photo-schemas.js';

export const ShopLocationSchema = z
  .object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  })
  .openapi('ShopLocation');

export const ShopSchema = z
  .object({
    name: z.string(),
    slogan: z.string().nullable(),
    address: z.string().nullable(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
    website: z.string().nullable(),
    location: ShopLocationSchema.nullable(),
    currency: z.string(),
    timezone: z.string(),
    logoUrl: z.string().nullable().openapi({
      description: 'Permanent public link to the logo; null when the shop has none',
    }),
  })
  .openapi('Shop');

export const UpdateShopSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    slogan: z.string().max(120).nullable(),
    address: z.string().max(200).nullable(),
    phone: z.string().max(40).nullable(),
    // Blank clears it; the web sends "" for an empty box.
    email: z.union([z.literal(''), z.string().trim().email().max(200)]).nullable(),
    website: z.string().max(200).nullable().openapi({
      description: 'With or without https://; stored as a link that opens',
    }),
    location: ShopLocationSchema.nullable().openapi({
      description: 'Where the portal map points; null hides the map',
    }),
    currency: z.enum(SHOP_CURRENCIES).optional().openapi({
      description: 'How amounts are written; left out, it stays as it is',
    }),
    timezone: z
      .string()
      .refine(isKnownTimezone, 'Unknown timezone')
      .optional()
      .openapi({ description: 'IANA name, e.g. America/Asuncion; left out, it stays as it is' }),
  })
  .openapi('UpdateShop');

export const UploadShopLogoSchema = z.object({ file: PhotoFileSchema });

export const ShopLogoParamsSchema = z.object({
  shopId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'shopId', in: 'path' } }),
  fileName: z
    .string()
    .min(1)
    .max(80)
    .openapi({ param: { name: 'fileName', in: 'path' } }),
});

export const ShopResponseSchema = z
  .object({ success: z.literal(true), data: ShopSchema })
  .openapi('ShopResponse');
