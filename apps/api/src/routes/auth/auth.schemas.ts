import { z } from '@hono/zod-openapi';

const RoleSchema = z.enum(['owner', 'front_desk', 'mechanic']);

export const ProfileResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      user: z.object({ id: z.string(), email: z.string(), name: z.string() }),
      shop: z.object({
        id: z.string(),
        name: z.string(),
        slug: z.string(),
        currency: z.string(),
        logoUrl: z.string().nullable(),
      }),
      role: RoleSchema,
    }),
  })
  .openapi('ProfileResponse');

export { ErrorResponseSchema } from '../../lib/shared-schemas.js';
