import { createRoute } from '@hono/zod-openapi';
import type { OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import type { AuthEnv } from '../../middleware/require-auth.js';
import { requireAuth } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';

import {
  ErrorResponseSchema,
  LoginRequestSchema,
  LogoutResponseSchema,
  ProfileResponseSchema,
  RefreshRequestSchema,
  TokensResponseSchema,
} from './auth.schemas.js';

const unauthorized = {
  content: { 'application/json': { schema: ErrorResponseSchema } },
  description: 'Missing, invalid or expired credentials',
};

const login = createRoute({
  method: 'post',
  path: '/login',
  tags: ['Auth'],
  summary: 'Sign in with email and password',
  request: {
    body: { content: { 'application/json': { schema: LoginRequestSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: TokensResponseSchema } },
      description: 'Signed in',
    },
    401: unauthorized,
    403: {
      content: { 'application/json': { schema: ErrorResponseSchema } },
      description: 'User has no shop',
    },
  },
});

const refresh = createRoute({
  method: 'post',
  path: '/refresh',
  tags: ['Auth'],
  summary: 'Exchange a refresh token for a new token pair',
  request: {
    body: { content: { 'application/json': { schema: RefreshRequestSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: TokensResponseSchema } },
      description: 'New token pair',
    },
    401: unauthorized,
  },
});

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

const logout = createRoute({
  method: 'post',
  path: '/logout',
  tags: ['Auth'],
  summary: 'Revoke the current session',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      content: { 'application/json': { schema: LogoutResponseSchema } },
      description: 'Signed out',
    },
    401: unauthorized,
  },
});

export function createAuthRoutes(authService: AuthService): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('/me', requireAuth(authService));
  routes.use('/logout', requireAuth(authService));

  routes.openapi(login, async (c) => {
    const { email, password } = c.req.valid('json');
    const tokens = await authService.login(email, password);
    return c.json({ success: true as const, data: tokens }, 200);
  });

  routes.openapi(refresh, async (c) => {
    const tokens = await authService.refresh(c.req.valid('json').refreshToken);
    return c.json({ success: true as const, data: tokens }, 200);
  });

  routes.openapi(me, async (c) => {
    const profile = await authService.getProfile(c.get('auth'));
    return c.json({ success: true as const, data: profile }, 200);
  });

  routes.openapi(logout, async (c) => {
    await authService.logout(c.get('auth'));
    return c.json({ success: true as const, data: { loggedOut: true as const } }, 200);
  });

  return routes;
}
