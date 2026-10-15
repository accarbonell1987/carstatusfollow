import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import { requireAuth, type AuthEnv } from '../../middleware/require-auth.js';
import type { AccountService } from '../../services/account.service.js';
import type { AuthService } from '../../services/auth.service.js';

import {
  AccountResponseSchema,
  ChangePasswordSchema,
  PasswordChangedResponseSchema,
  UpdateAccountSchema,
} from './account.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Account'];

const updateAccount = createRoute({
  method: 'put',
  path: '/',
  tags,
  security,
  summary: 'Change your own name or email; omitted fields keep their value',
  request: {
    body: { content: { 'application/json': { schema: UpdateAccountSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: AccountResponseSchema } },
      description: 'Updated',
    },
    400: errorResponse('Validation error'),
    401: errorResponse('Not signed in'),
    409: errorResponse('Email used by another account'),
  },
});

const changePassword = createRoute({
  method: 'put',
  path: '/password',
  tags,
  security,
  summary: 'Change your own password; your other sessions end',
  request: {
    body: { content: { 'application/json': { schema: ChangePasswordSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: PasswordChangedResponseSchema } },
      description: 'Password changed',
    },
    400: errorResponse('Validation error or wrong current password'),
    401: errorResponse('Not signed in'),
  },
});

/** Any signed-in member, whatever the role: these act only on the caller's own account. */
export function createAccountRoutes(
  accountService: AccountService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  routes.openapi(updateAccount, async (c) => {
    const account = await accountService.updateProfile(c.get('auth'), c.req.valid('json'));
    return c.json({ success: true as const, data: account }, 200);
  });

  routes.openapi(changePassword, async (c) => {
    const { currentPassword, newPassword } = c.req.valid('json');
    await accountService.changePassword(c.get('auth'), currentPassword, newPassword);
    return c.json({ success: true as const, data: { passwordChanged: true as const } }, 200);
  });

  return routes;
}
