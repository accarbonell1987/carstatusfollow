import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { DeletedResponseSchema, errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import {
  requireAuth,
  requireModule,
  requireRole,
  type AuthEnv,
} from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { MaintenanceRuleService } from '../../services/maintenance-rule.service.js';

import {
  CreateMaintenanceRuleSchema,
  MaintenanceRuleListResponseSchema,
  MaintenanceRuleResponseSchema,
  toMaintenanceRuleChanges,
  toMaintenanceRuleDto,
  toMaintenanceRuleInput,
  UpdateMaintenanceRuleSchema,
} from './maintenance-rules.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['MaintenanceRules'];

// Plans shape what the shop promises its customers; like prices, they are the owner's call.
const canWrite = requireRole('owner');

const listRules = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'List every maintenance rule of the shop, by service name',
  responses: {
    200: {
      content: { 'application/json': { schema: MaintenanceRuleListResponseSchema } },
      description: 'The rules',
    },
    401: errorResponse('Not signed in'),
  },
});

const getRule = createRoute({
  method: 'get',
  path: '/{id}',
  tags,
  security,
  summary: 'Get a maintenance rule',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: MaintenanceRuleResponseSchema } },
      description: 'The rule',
    },
    404: errorResponse('Not found'),
  },
});

const createRule = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Create a rule: every X distance or Y months for a service',
  request: {
    body: {
      content: { 'application/json': { schema: CreateMaintenanceRuleSchema } },
      required: true,
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: MaintenanceRuleResponseSchema } },
      description: 'Created',
    },
    400: errorResponse('Validation error or no interval'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Service type not found'),
    409: errorResponse('Another rule covers this service for that vehicle type'),
  },
});

const updateRule = createRoute({
  method: 'put',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Update a rule; omitted fields keep their value',
  request: {
    params: IdParamSchema,
    body: {
      content: { 'application/json': { schema: UpdateMaintenanceRuleSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: MaintenanceRuleResponseSchema } },
      description: 'Updated',
    },
    400: errorResponse('Validation error or no interval'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('Another rule covers this service for that vehicle type'),
  },
});

const deleteRule = createRoute({
  method: 'delete',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Delete a rule; reminders it already produced stay',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: DeletedResponseSchema } },
      description: 'Deleted',
    },
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
  },
});

export function createMaintenanceRuleRoutes(
  ruleService: MaintenanceRuleService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));
  routes.use('*', requireModule('maintenance'));

  routes.openapi(listRules, async (c) => {
    const rules = await ruleService.list(c.get('auth').shopId);
    return c.json({ success: true as const, data: rules.map(toMaintenanceRuleDto) }, 200);
  });

  routes.openapi(getRule, async (c) => {
    const rule = await ruleService.get(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: toMaintenanceRuleDto(rule) }, 200);
  });

  routes.openapi(createRule, async (c) => {
    const rule = await ruleService.create(
      c.get('auth').shopId,
      toMaintenanceRuleInput(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toMaintenanceRuleDto(rule) }, 201);
  });

  routes.openapi(updateRule, async (c) => {
    const rule = await ruleService.update(
      c.get('auth').shopId,
      c.req.valid('param').id,
      toMaintenanceRuleChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toMaintenanceRuleDto(rule) }, 200);
  });

  routes.openapi(deleteRule, async (c) => {
    await ruleService.delete(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  return routes;
}
