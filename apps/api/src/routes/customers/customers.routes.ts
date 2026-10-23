import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { DeletedResponseSchema, errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { CustomerService } from '../../services/customer.service.js';

import {
  CreateCustomerSchema,
  CustomerPageResponseSchema,
  CustomerQuerySchema,
  CustomerResponseSchema,
  toCustomerChanges,
  toCustomerDto,
  toCustomerInput,
  UpdateCustomerSchema,
} from './customers.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Customers'];

// The service advisor (front desk) registers customers; deleting is the owner's call.
const canWrite = requireRole('front_desk');
const canDelete = requireRole('owner');

const listResponses = {
  200: {
    content: { 'application/json': { schema: CustomerPageResponseSchema } },
    description: 'A page of customers',
  },
  401: errorResponse('Not signed in'),
};

const listCustomers = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'List customers, searching name, phone, email or document',
  request: { query: CustomerQuerySchema },
  responses: listResponses,
});

// `/filter` is the path @core/core's CrudService.filter() calls.
const filterCustomers = createRoute({ ...listCustomers, path: '/filter' });

const getCustomer = createRoute({
  method: 'get',
  path: '/{id}',
  tags,
  security,
  summary: 'Get a customer',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: CustomerResponseSchema } },
      description: 'The customer',
    },
    404: errorResponse('Not found'),
  },
});

const createCustomer = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Create a customer',
  request: {
    body: { content: { 'application/json': { schema: CreateCustomerSchema } }, required: true },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: CustomerResponseSchema } },
      description: 'Created',
    },
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
  },
});

const updateCustomer = createRoute({
  method: 'put',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Update a customer; omitted fields keep their value',
  request: {
    params: IdParamSchema,
    body: { content: { 'application/json': { schema: UpdateCustomerSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: CustomerResponseSchema } },
      description: 'Updated',
    },
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
  },
});

const deleteCustomer = createRoute({
  method: 'delete',
  path: '/{id}',
  tags,
  security,
  middleware: [canDelete] as const,
  summary: 'Delete a customer without vehicles',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: DeletedResponseSchema } },
      description: 'Deleted',
    },
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('Customer still has vehicles'),
  },
});

export function createCustomerRoutes(
  customerService: CustomerService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  const list: Parameters<typeof routes.openapi<typeof listCustomers>>[1] = async (c) => {
    const page = await customerService.list(c.get('auth').shopId, c.req.valid('query'));
    return c.json(
      { success: true as const, data: { ...page, data: page.data.map(toCustomerDto) } },
      200
    );
  };
  routes.openapi(listCustomers, list);
  routes.openapi(filterCustomers, list);

  routes.openapi(getCustomer, async (c) => {
    const customer = await customerService.get(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: toCustomerDto(customer) }, 200);
  });

  routes.openapi(createCustomer, async (c) => {
    const customer = await customerService.create(
      c.get('auth').shopId,
      toCustomerInput(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toCustomerDto(customer) }, 201);
  });

  routes.openapi(updateCustomer, async (c) => {
    const customer = await customerService.update(
      c.get('auth').shopId,
      c.req.valid('param').id,
      toCustomerChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toCustomerDto(customer) }, 200);
  });

  routes.openapi(deleteCustomer, async (c) => {
    await customerService.delete(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  return routes;
}
