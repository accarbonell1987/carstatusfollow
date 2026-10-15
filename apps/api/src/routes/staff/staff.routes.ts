import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { DeletedResponseSchema, errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { StaffService } from '../../services/staff.service.js';

import {
  CreateStaffMemberSchema,
  PasswordResetResponseSchema,
  ResetPasswordSchema,
  StaffListResponseSchema,
  StaffMemberResponseSchema,
  toStaffMemberDto,
  UpdateStaffMemberSchema,
} from './staff.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Staff'];

const forbidden = errorResponse('Only owners manage the team');
const selfOrLastOwner = errorResponse(
  'The owner acted on themselves, or the shop would be left without an owner'
);

const listStaff = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: "The shop's team, by name",
  responses: {
    200: {
      content: { 'application/json': { schema: StaffListResponseSchema } },
      description: 'Every member of the shop',
    },
    401: errorResponse('Not signed in'),
    403: forbidden,
  },
});

const addStaffMember = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  summary: 'Add a member; an existing account joins the shop instead of a new one being created',
  request: {
    body: {
      content: { 'application/json': { schema: CreateStaffMemberSchema } },
      required: true,
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: StaffMemberResponseSchema } },
      description: 'Added',
    },
    400: errorResponse('Validation error'),
    403: forbidden,
    409: errorResponse('Already on the team'),
  },
});

const changeRole = createRoute({
  method: 'put',
  path: '/{id}',
  tags,
  security,
  summary: "Change a member's role",
  request: {
    params: IdParamSchema,
    body: {
      content: { 'application/json': { schema: UpdateStaffMemberSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: StaffMemberResponseSchema } },
      description: 'Updated',
    },
    403: forbidden,
    404: errorResponse('Not a member of this shop'),
    409: selfOrLastOwner,
  },
});

const removeStaffMember = createRoute({
  method: 'delete',
  path: '/{id}',
  tags,
  security,
  summary: 'Remove a member from the shop and end their sessions in it',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: DeletedResponseSchema } },
      description: 'Removed',
    },
    403: forbidden,
    404: errorResponse('Not a member of this shop'),
    409: selfOrLastOwner,
  },
});

const resetPassword = createRoute({
  method: 'put',
  path: '/{id}/password',
  tags,
  security,
  summary: "Set a member's password and end all their sessions",
  request: {
    params: IdParamSchema,
    body: { content: { 'application/json': { schema: ResetPasswordSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: PasswordResetResponseSchema } },
      description: 'Password set',
    },
    400: errorResponse('Validation error'),
    403: forbidden,
    404: errorResponse('Not a member of this shop'),
    409: errorResponse('The owner acted on themselves, or the account belongs to another shop'),
  },
});

export function createStaffRoutes(
  staffService: StaffService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));
  // Who works in the shop, and as what, is the owner's call.
  routes.use('*', requireRole('owner'));

  routes.openapi(listStaff, async (c) => {
    const members = await staffService.list(c.get('auth').shopId);
    return c.json({ success: true as const, data: members.map(toStaffMemberDto) }, 200);
  });

  routes.openapi(addStaffMember, async (c) => {
    const member = await staffService.add(c.get('auth').shopId, c.req.valid('json'));
    return c.json({ success: true as const, data: toStaffMemberDto(member) }, 201);
  });

  routes.openapi(changeRole, async (c) => {
    const member = await staffService.changeRole(
      c.get('auth'),
      c.req.valid('param').id,
      c.req.valid('json').role
    );
    return c.json({ success: true as const, data: toStaffMemberDto(member) }, 200);
  });

  routes.openapi(removeStaffMember, async (c) => {
    await staffService.remove(c.get('auth'), c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  routes.openapi(resetPassword, async (c) => {
    await staffService.resetPassword(
      c.get('auth'),
      c.req.valid('param').id,
      c.req.valid('json').password
    );
    return c.json({ success: true as const, data: { passwordReset: true as const } }, 200);
  });

  return routes;
}
