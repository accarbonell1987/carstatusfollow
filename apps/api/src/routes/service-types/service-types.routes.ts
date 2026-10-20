import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import {
  DeletedResponseSchema,
  errorResponse,
  IdParamSchema,
  PageQuerySchema,
} from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { ServiceTypeService } from '../../services/service-type.service.js';

import {
  CreateServiceTypeSchema,
  ServiceTypePageResponseSchema,
  ServiceTypeResponseSchema,
  toServiceTypeChanges,
  toServiceTypeDto,
  toServiceTypeInput,
  UpdateServiceTypeSchema,
} from './service-types.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['ServiceTypes'];

// Prices are the owner's call; the rest of the staff reads the catalog.
const canWrite = requireRole('owner');
// The front desk may add a missing entry while filling an order; changing or deleting one
// stays with the owner.
const canCreate = requireRole('owner', 'front_desk');

const listResponses = {
  200: {
    content: { 'application/json': { schema: ServiceTypePageResponseSchema } },
    description: 'A page of service types',
  },
  401: errorResponse('Not signed in'),
};

const listServiceTypes = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'List service types, searching name or description',
  request: { query: PageQuerySchema },
  responses: listResponses,
});

// `/filter` is the path @core/core's CrudService.filter() calls.
const filterServiceTypes = createRoute({ ...listServiceTypes, path: '/filter' });

const getServiceType = createRoute({
  method: 'get',
  path: '/{id}',
  tags,
  security,
  summary: 'Get a service type',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: ServiceTypeResponseSchema } },
      description: 'The serviceType',
    },
    404: errorResponse('Not found'),
  },
});

const createServiceType = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  middleware: [canCreate] as const,
  summary: 'Create a service type',
  request: {
    body: { content: { 'application/json': { schema: CreateServiceTypeSchema } }, required: true },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: ServiceTypeResponseSchema } },
      description: 'Created',
    },
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
    409: errorResponse('Name already used'),
  },
});

const updateServiceType = createRoute({
  method: 'put',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Update a service type; omitted fields keep their value',
  request: {
    params: IdParamSchema,
    body: { content: { 'application/json': { schema: UpdateServiceTypeSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: ServiceTypeResponseSchema } },
      description: 'Updated',
    },
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('Name already used'),
  },
});

const deleteServiceType = createRoute({
  method: 'delete',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Delete a service type',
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

export function createServiceTypeRoutes(
  serviceTypeService: ServiceTypeService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  const list: Parameters<typeof routes.openapi<typeof listServiceTypes>>[1] = async (c) => {
    const page = await serviceTypeService.list(c.get('auth').shopId, c.req.valid('query'));
    return c.json(
      { success: true as const, data: { ...page, data: page.data.map(toServiceTypeDto) } },
      200
    );
  };
  routes.openapi(listServiceTypes, list);
  routes.openapi(filterServiceTypes, list);

  routes.openapi(getServiceType, async (c) => {
    const serviceType = await serviceTypeService.get(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: toServiceTypeDto(serviceType) }, 200);
  });

  routes.openapi(createServiceType, async (c) => {
    const serviceType = await serviceTypeService.create(
      c.get('auth').shopId,
      toServiceTypeInput(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toServiceTypeDto(serviceType) }, 201);
  });

  routes.openapi(updateServiceType, async (c) => {
    const serviceType = await serviceTypeService.update(
      c.get('auth').shopId,
      c.req.valid('param').id,
      toServiceTypeChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toServiceTypeDto(serviceType) }, 200);
  });

  routes.openapi(deleteServiceType, async (c) => {
    await serviceTypeService.delete(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  return routes;
}
