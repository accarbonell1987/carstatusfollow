import { createRoute } from '@hono/zod-openapi';
import type { OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import type { AuthEnv } from '../../middleware/require-auth.js';
import { requireAuth } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';

import { ErrorResponseSchema, ProfileResponseSchema } from './auth.schemas.js';

const unauthorized = {
  content: { 'application/json': { schema: ErrorResponseSchema } },
  description: 'Missing, invalid or expired credentials',
};

const me = createRoute({
  method: 'get',
  path: '/me',
  tags: ['Auth'],
  summary: 'Current user, shop and role',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      content: { 'application/json': { schema: ProfileResponseSchema } },
      description: 'Profile',
    },
    401: unauthorized,
  },
});

export function createAuthRoutes(authService: AuthService): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('/me', requireAuth(authService));
  routes.openapi(me, async (c) => {
    const profile = await authService.getProfile(c.get('auth'));
    return c.json({ success: true as const, data: profile }, 200);
  });

  return routes;
}
