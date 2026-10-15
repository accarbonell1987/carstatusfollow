import { z } from '@hono/zod-openapi';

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
    location: ShopLocationSchema.nullable(),
    currency: z.string(),
    timezone: z.string(),
  })
  .openapi('Shop');

export const UpdateShopSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    slogan: z.string().max(120).nullable(),
    address: z.string().max(200).nullable(),
    phone: z.string().max(40).nullable(),
    location: ShopLocationSchema.nullable().openapi({
      description: 'Where the portal map points; null hides the map',
    }),
  })
  .openapi('UpdateShop');

export const ShopResponseSchema = z
  .object({ success: z.literal(true), data: ShopSchema })
  .openapi('ShopResponse');
