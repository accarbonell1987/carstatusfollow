import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import {
  DeletedResponseSchema,
  errorResponse,
  IdParamSchema,
  toChanges,
} from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { ServiceOrderService } from '../../services/service-order.service.js';

import {
  AddItemSchema,
  ChangeStatusSchema,
  ItemParamsSchema,
  OpenServiceOrderSchema,
  ServiceOrderPageResponseSchema,
  ServiceOrderQuerySchema,
  ServiceOrderResponseSchema,
  StatusHistoryResponseSchema,
  toServiceOrderDto,
  toServiceOrderSummaryDto,
  toStatusChangeDto,
  UpdateItemSchema,
  UpdateServiceOrderSchema,
} from './service-orders.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Service orders'];

// The service advisor (front desk) opens and updates orders.
// Deleting is the owner's call. Owners pass every check.
const canOpen = requireRole('front_desk');
const canDelete = requireRole('owner');

const orderResponse = (description: string) => ({
  content: { 'application/json': { schema: ServiceOrderResponseSchema } },
  description,
});

const jsonBody = <T>(schema: T) => ({
  content: { 'application/json': { schema } },
  required: true,
});

const listOrders = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'List orders, newest first; search by number, plate, vehicle, customer or complaint',
  request: { query: ServiceOrderQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: ServiceOrderPageResponseSchema } },
      description: 'A page of orders',
    },
    401: errorResponse('Not signed in'),
  },
});

// `/filter` is the path @core/core's CrudService.filter() calls.
const filterOrders = createRoute({ ...listOrders, path: '/filter' });

const getOrder = createRoute({
  method: 'get',
  path: '/{id}',
  tags,
  security,
  summary: 'Get an order with its items',
  request: { params: IdParamSchema },
  responses: { 200: orderResponse('The order'), 404: errorResponse('Not found') },
});

const openOrder = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  middleware: [canOpen] as const,
  summary: 'Open an order for a vehicle; its owner becomes the order customer',
  request: { body: jsonBody(OpenServiceOrderSchema) },
  responses: {
    201: orderResponse('Opened'),
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Vehicle or draft not found'),
    409: errorResponse('The draft already opened an order'),
  },
});

const updateOrder = createRoute({
  method: 'put',
  path: '/{id}',
  tags,
  security,
  summary: 'Update complaint, diagnosis, notes, odometer or tax; omitted fields keep their value',
  request: { params: IdParamSchema, body: jsonBody(UpdateServiceOrderSchema) },
  responses: {
    200: orderResponse('Updated'),
    404: errorResponse('Not found'),
    409: errorResponse('Order is locked'),
  },
});

const changeStatus = createRoute({
  method: 'post',
  path: '/{id}/status',
  tags,
  security,
  summary: 'Move the order to another status',
  request: { params: IdParamSchema, body: jsonBody(ChangeStatusSchema) },
  responses: {
    200: orderResponse('Status changed'),
    404: errorResponse('Not found'),
    409: errorResponse('Status change not allowed'),
  },
});

const statusHistory = createRoute({
  method: 'get',
  path: '/{id}/status-history',
  tags,
  security,
  summary: "The order's status changes, oldest first: from, to, who and when",
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: StatusHistoryResponseSchema } },
      description: 'The status changes',
    },
    404: errorResponse('Not found'),
  },
});

const deleteOrder = createRoute({
  method: 'delete',
  path: '/{id}',
  tags,
  security,
  middleware: [canDelete] as const,
  summary: 'Delete an order still received or cancelled',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: DeletedResponseSchema } },
      description: 'Deleted',
    },
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('Order has work on it'),
  },
});

const addItem = createRoute({
  method: 'post',
  path: '/{id}/items',
  tags,
  security,
  summary: 'Add labor or a part; catalog references fill in name and price when omitted',
  request: { params: IdParamSchema, body: jsonBody(AddItemSchema) },
  responses: {
    201: orderResponse('The order with the new item and totals'),
    400: errorResponse('Validation error'),
    404: errorResponse('Order or catalog entry not found'),
    409: errorResponse('Order is locked'),
  },
});

const updateItem = createRoute({
  method: 'put',
  path: '/{id}/items/{itemId}',
  tags,
  security,
  summary: 'Change an item; omitted fields keep their value',
  request: { params: ItemParamsSchema, body: jsonBody(UpdateItemSchema) },
  responses: {
    200: orderResponse('The order with updated totals'),
    404: errorResponse('Not found'),
    409: errorResponse('Order is locked'),
  },
});

const removeItem = createRoute({
  method: 'delete',
  path: '/{id}/items/{itemId}',
  tags,
  security,
  summary: 'Remove an item',
  request: { params: ItemParamsSchema },
  responses: {
    200: orderResponse('The order with updated totals'),
    404: errorResponse('Not found'),
    409: errorResponse('Order is locked'),
  },
});

export function createServiceOrderRoutes(
  orderService: ServiceOrderService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  const list: Parameters<typeof routes.openapi<typeof listOrders>>[1] = async (c) => {
    const page = await orderService.list(c.get('auth').shopId, c.req.valid('query'));
    return c.json(
      { success: true as const, data: { ...page, data: page.data.map(toServiceOrderSummaryDto) } },
      200
    );
  };
  routes.openapi(listOrders, list);
  routes.openapi(filterOrders, list);

  routes.openapi(getOrder, async (c) => {
    const order = await orderService.get(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: toServiceOrderDto(order) }, 200);
  });

  routes.openapi(openOrder, async (c) => {
    const body = c.req.valid('json');
    const { shopId, userId } = c.get('auth');
    const order = await orderService.open(shopId, {
      vehicleId: body.vehicleId,
      notifyCustomer: body.notifyCustomer,
      odometerIn: body.odometerIn ?? null,
      complaint: body.complaint ?? null,
      notes: body.notes ?? null,
      intake: body.intake,
      intakeDraftId: body.intakeDraftId,
      openedById: userId,
    });
    return c.json({ success: true as const, data: toServiceOrderDto(order) }, 201);
  });

  routes.openapi(updateOrder, async (c) => {
    const order = await orderService.updateDetails(
      c.get('auth').shopId,
      c.req.valid('param').id,
      toChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toServiceOrderDto(order) }, 200);
  });

  routes.openapi(changeStatus, async (c) => {
    const { shopId, userId } = c.get('auth');
    const order = await orderService.changeStatus(
      shopId,
      c.req.valid('param').id,
      c.req.valid('json').status,
      userId
    );
    return c.json({ success: true as const, data: toServiceOrderDto(order) }, 200);
  });

  routes.openapi(statusHistory, async (c) => {
    const changes = await orderService.statusHistory(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: changes.map(toStatusChangeDto) }, 200);
  });

  routes.openapi(deleteOrder, async (c) => {
    await orderService.delete(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  routes.openapi(addItem, async (c) => {
    const order = await orderService.addItem(
      c.get('auth').shopId,
      c.req.valid('param').id,
      c.req.valid('json')
    );
    return c.json({ success: true as const, data: toServiceOrderDto(order) }, 201);
  });

  routes.openapi(updateItem, async (c) => {
    const { id, itemId } = c.req.valid('param');
    const order = await orderService.updateItem(
      c.get('auth').shopId,
      id,
      itemId,
      toChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toServiceOrderDto(order) }, 200);
  });

  routes.openapi(removeItem, async (c) => {
    const { id, itemId } = c.req.valid('param');
    const order = await orderService.removeItem(c.get('auth').shopId, id, itemId);
    return c.json({ success: true as const, data: toServiceOrderDto(order) }, 200);
  });

  return routes;
}
