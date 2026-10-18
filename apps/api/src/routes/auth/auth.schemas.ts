import { z } from '@hono/zod-openapi';

export const LoginRequestSchema = z
  .object({
    email: z.string().email().openapi({ example: 'owner@example.com' }),
    password: z.string().min(1).openapi({ example: 'change-me-please' }),
  })
  .openapi('LoginRequest');

export const RefreshRequestSchema = z
  .object({
    refreshToken: z.string().min(1),
  })
  .openapi('RefreshRequest');

const TokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z
    .number()
    .int()
    .openapi({ example: 900, description: 'Seconds until the access token expires' }),
});

export const TokensResponseSchema = z
  .object({ success: z.literal(true), data: TokensSchema })
  .openapi('TokensResponse');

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

export const LogoutResponseSchema = z
  .object({ success: z.literal(true), data: z.object({ loggedOut: z.literal(true) }) })
  .openapi('LogoutResponse');

export { ErrorResponseSchema } from '../../lib/shared-schemas.js';
