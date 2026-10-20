import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import {
  DeletedResponseSchema,
  errorResponse,
  IdParamSchema,
  PageQuerySchema,
  toChanges,
} from '../../lib/shared-schemas.js';
import {
  requireAuth,
  requireModule,
  requireRole,
  type AuthEnv,
} from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { RepairTemplateService } from '../../services/repair-template.service.js';

import {
  CreateRepairTemplateSchema,
  RepairTemplatePageResponseSchema,
  RepairTemplateResponseSchema,
  toRepairTemplateDto,
  UpdateRepairTemplateSchema,
} from './repair-templates.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Repair templates'];

// Whoever plans repairs keeps the templates they start from.
const canWrite = requireRole('front_desk');

const templateResponse = (description: string) => ({
  content: { 'application/json': { schema: RepairTemplateResponseSchema } },
  description,
});

const listTemplates = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'List repair templates by name, searching the name or a stage title',
  request: { query: PageQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: RepairTemplatePageResponseSchema } },
      description: 'A page of repair templates with their stages',
    },
    401: errorResponse('Not signed in'),
  },
});

// `/filter` is the path @core/core's CrudService.filter() calls.
const filterTemplates = createRoute({ ...listTemplates, path: '/filter' });

const getTemplate = createRoute({
  method: 'get',
  path: '/{id}',
  tags,
  security,
  summary: 'Get a repair template',
  request: { params: IdParamSchema },
  responses: {
    200: templateResponse('The template'),
    404: errorResponse('Not found'),
  },
});

const createTemplate = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Save a plan of stages to start repairs from',
  request: {
    body: {
      content: { 'application/json': { schema: CreateRepairTemplateSchema } },
      required: true,
    },
  },
  responses: {
    201: templateResponse('Created'),
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
    409: errorResponse('Name already used'),
  },
});

const updateTemplate = createRoute({
  method: 'put',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Update a repair template; stages, when sent, replace the whole list',
  request: {
    params: IdParamSchema,
    body: {
      content: { 'application/json': { schema: UpdateRepairTemplateSchema } },
      required: true,
    },
  },
  responses: {
    200: templateResponse('Updated'),
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('Name already used'),
  },
});

const deleteTemplate = createRoute({
  method: 'delete',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Delete a repair template; repairs opened from it keep their stages',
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

export function createRepairTemplateRoutes(
  repairTemplateService: RepairTemplateService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));
  routes.use('*', requireModule('repairs'));

  const list: Parameters<typeof routes.openapi<typeof listTemplates>>[1] = async (c) => {
    const page = await repairTemplateService.list(c.get('auth').shopId, c.req.valid('query'));
    return c.json(
      { success: true as const, data: { ...page, data: page.data.map(toRepairTemplateDto) } },
      200
    );
  };
  routes.openapi(listTemplates, list);
  routes.openapi(filterTemplates, list);

  routes.openapi(getTemplate, async (c) => {
    const template = await repairTemplateService.get(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: toRepairTemplateDto(template) }, 200);
  });

  routes.openapi(createTemplate, async (c) => {
    const template = await repairTemplateService.create(c.get('auth').shopId, c.req.valid('json'));
    return c.json({ success: true as const, data: toRepairTemplateDto(template) }, 201);
  });

  routes.openapi(updateTemplate, async (c) => {
    const template = await repairTemplateService.update(
      c.get('auth').shopId,
      c.req.valid('param').id,
      toChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toRepairTemplateDto(template) }, 200);
  });

  routes.openapi(deleteTemplate, async (c) => {
    await repairTemplateService.delete(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  return routes;
}
