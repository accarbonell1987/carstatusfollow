import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse } from '../../lib/shared-schemas.js';
import {
  readBearerToken,
  requireAuth,
  requireRole,
  type AuthEnv,
} from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { TeamService } from '../../services/team.service.js';

const RoleSchema = z.enum(['owner', 'front_desk']);

const TeamMemberSchema = z
  .object({
    id: z.string(),
    email: z.string(),
    name: z.string().nullable(),
    isAdmin: z.boolean(),
    status: z.enum(['active', 'pending', 'suspended']),
    role: RoleSchema.nullable(),
  })
  .openapi('TeamMember');

const MemberParamsSchema = z.object({
  memberId: z
    .string()
    .min(1)
    .openapi({ param: { name: 'memberId', in: 'path' } }),
});

const SetRoleSchema = z.object({ role: RoleSchema.nullable() });

const listTeam = createRoute({
  method: 'get',
  path: '/',
  tags: ['Team'],
  security: [{ bearerAuth: [] }],
  summary: "The organization's people and their CarStatus role",
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({ success: z.literal(true), data: z.array(TeamMemberSchema) }),
        },
      },
      description: 'The team',
    },
    401: errorResponse('Not signed in'),
    403: errorResponse("Not the organization's admin"),
    502: errorResponse('The IAM did not answer'),
  },
});

const setRole = createRoute({
  method: 'put',
  path: '/{memberId}/role',
  tags: ['Team'],
  security: [{ bearerAuth: [] }],
  summary: "Change a member's CarStatus role; null takes it away",
  request: {
    params: MemberParamsSchema,
    body: { content: { 'application/json': { schema: SetRoleSchema } }, required: true },
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({ success: z.literal(true), data: TeamMemberSchema }),
        },
      },
      description: 'The member with the new role',
    },
    401: errorResponse('Not signed in'),
    403: errorResponse("Not the organization's admin"),
    404: errorResponse('No such member'),
    409: errorResponse('An admin, or a role the IAM does not have'),
    502: errorResponse('The IAM did not answer'),
  },
});

/**
 * Owners see the team; the IAM itself only answers its admin, whose token goes along. Who is
 * in the organization is decided in Corehub, where people are invited.
 */
export function createTeamRoutes(
  teamService: TeamService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();
  routes.use('*', requireAuth(authService), requireRole('owner'));

  routes.openapi(listTeam, async (c) => {
    const members = await teamService.list(
      readBearerToken(c.req.header('Authorization')),
      c.get('auth').shopId
    );
    return c.json({ success: true as const, data: members }, 200);
  });

  routes.openapi(setRole, async (c) => {
    const { role } = c.req.valid('json');
    const member = await teamService.setRole(
      readBearerToken(c.req.header('Authorization')),
      c.req.valid('param').memberId,
      role
    );
    return c.json({ success: true as const, data: member }, 200);
  });

  return routes;
}
