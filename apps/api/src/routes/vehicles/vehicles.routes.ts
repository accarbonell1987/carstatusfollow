import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { MAX_PHOTOS_PER_VEHICLE } from '../../domain/vehicle-photo.js';
import { createApiRouter } from '../../lib/create-api-router.js';
import { photoUploadLimit, toPhotoUpload } from '../../lib/create-photo-routes.js';
import { toFileList } from '../../lib/photo-schemas.js';
import { DeletedResponseSchema, errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requireAuth, requireRole, type AuthEnv } from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { VehicleService } from '../../services/vehicle.service.js';

import {
  parseVehicleField,
  RegisterVehicleFormSchema,
  VehiclePageResponseSchema,
  VehicleResponseSchema,
  toVehicleChanges,
  toVehicleDto,
  toVehicleInput,
  UpdateVehicleSchema,
  VehicleQuerySchema,
} from './vehicles.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Vehicles'];

// The service advisor (front desk) registers vehicles. Owners pass every check.
const canWrite = requireRole('front_desk');
const canDelete = requireRole('owner');

const listResponses = {
  200: {
    content: { 'application/json': { schema: VehiclePageResponseSchema } },
    description: 'A page of vehicles',
  },
  401: errorResponse('Not signed in'),
};

const listVehicles = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'List vehicles, searching plate, VIN, make, model or owner',
  request: { query: VehicleQuerySchema },
  responses: listResponses,
});

// `/filter` is the path @core/core's CrudService.filter() calls.
const filterVehicles = createRoute({ ...listVehicles, path: '/filter' });

const getVehicle = createRoute({
  method: 'get',
  path: '/{id}',
  tags,
  security,
  summary: 'Get a vehicle',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: VehicleResponseSchema } },
      description: 'The vehicle',
    },
    404: errorResponse('Not found'),
  },
});

const createVehicle = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  middleware: [canWrite, photoUploadLimit(MAX_PHOTOS_PER_VEHICLE)] as const,
  summary: 'Register a vehicle with its photos',
  description:
    'All or nothing: if a photo cannot be stored, the vehicle is not created. At least one ' +
    'photo is required (VEHICLE_PHOTO_REQUIRED).',
  request: {
    body: {
      content: { 'multipart/form-data': { schema: RegisterVehicleFormSchema } },
      required: true,
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: VehicleResponseSchema } },
      description: 'Created',
    },
    400: errorResponse('Validation error, or no photo'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Owner not found'),
    409: errorResponse('Plate or VIN already in use, or too many photos'),
    413: errorResponse('A photo is too large'),
    415: errorResponse('A file is not a JPEG, PNG or WebP image'),
    503: errorResponse('Photo storage not configured'),
  },
});

const updateVehicle = createRoute({
  method: 'put',
  path: '/{id}',
  tags,
  security,
  middleware: [canWrite] as const,
  summary: 'Update a vehicle; omitted fields keep their value',
  request: {
    params: IdParamSchema,
    body: { content: { 'application/json': { schema: UpdateVehicleSchema } }, required: true },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: VehicleResponseSchema } },
      description: 'Updated',
    },
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('Plate or VIN already in use'),
  },
});

const deleteVehicle = createRoute({
  method: 'delete',
  path: '/{id}',
  tags,
  security,
  middleware: [canDelete] as const,
  summary: 'Delete a vehicle',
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

export function createVehicleRoutes(
  vehicleService: VehicleService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));

  const list: Parameters<typeof routes.openapi<typeof listVehicles>>[1] = async (c) => {
    const page = await vehicleService.list(c.get('auth').shopId, c.req.valid('query'));
    return c.json(
      { success: true as const, data: { ...page, data: page.data.map(toVehicleDto) } },
      200
    );
  };
  routes.openapi(listVehicles, list);
  routes.openapi(filterVehicles, list);

  routes.openapi(getVehicle, async (c) => {
    const vehicle = await vehicleService.get(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: toVehicleDto(vehicle) }, 200);
  });

  routes.openapi(createVehicle, async (c) => {
    const { shopId, userId } = c.get('auth');
    const form = c.req.valid('form');
    const input = toVehicleInput(parseVehicleField(form.vehicle));
    const thumbnails = toFileList(form.thumbnails);
    const photos = await Promise.all(
      toFileList(form.photos).map((file, index) => toPhotoUpload(file, userId, thumbnails[index]))
    );
    const vehicle = await vehicleService.create(shopId, input, photos, userId);
    return c.json({ success: true as const, data: toVehicleDto(vehicle) }, 201);
  });

  routes.openapi(updateVehicle, async (c) => {
    const vehicle = await vehicleService.update(
      c.get('auth').shopId,
      c.req.valid('param').id,
      toVehicleChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toVehicleDto(vehicle) }, 200);
  });

  routes.openapi(deleteVehicle, async (c) => {
    await vehicleService.delete(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  return routes;
}
