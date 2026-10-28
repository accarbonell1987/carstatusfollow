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
import type { MaintenanceDueService } from '../../services/maintenance-due.service.js';
import type { VehicleMaintenancePlanService } from '../../services/vehicle-maintenance-plan.service.js';

import {
  MaintenanceDuePageResponseSchema,
  MaintenanceDueQuerySchema,
  MaintenanceDueResponseSchema,
  MaintenanceSettingsResponseSchema,
  RecordLastDoneSchema,
  SaveVehicleServiceSchema,
  SnoozeMaintenanceDueSchema,
  toMaintenanceDueDto,
  toMaintenanceSettingsDto,
  toVehiclePlanDto,
  UpdateMaintenanceSettingsSchema,
  VehicleParamSchema,
  VehiclePlanResponseSchema,
  VehicleServiceParamSchema,
} from './maintenance.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Maintenance'];

// Front desk works the call list and each vehicle's plan; the thresholds are the owner's.
const canFollowUp = requireRole('front_desk');
const canConfigure = requireRole('owner');

const listDue = createRoute({
  method: 'get',
  path: '/due',
  tags,
  security,
  summary: 'List reminders, most urgent first',
  request: { query: MaintenanceDueQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: MaintenanceDuePageResponseSchema } },
      description: 'A page of reminders',
    },
    401: errorResponse('Not signed in'),
  },
});

const snoozeDue = createRoute({
  method: 'post',
  path: '/due/{id}/snooze',
  tags,
  security,
  middleware: [canFollowUp] as const,
  summary: 'Postpone a reminder until a later day, or bring it back with null',
  request: {
    params: IdParamSchema,
    body: {
      content: { 'application/json': { schema: SnoozeMaintenanceDueSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: MaintenanceDueResponseSchema } },
      description: 'The reminder',
    },
    400: errorResponse('Not a later day'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
  },
});

const dismissDue = createRoute({
  method: 'delete',
  path: '/due/{id}',
  tags,
  security,
  middleware: [canFollowUp] as const,
  summary: 'Drop a reminder; the next finished order with that service writes a new one',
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

const getSettings = createRoute({
  method: 'get',
  path: '/settings',
  tags,
  security,
  summary: 'How close a reminder must be to count as due',
  responses: {
    200: {
      content: { 'application/json': { schema: MaintenanceSettingsResponseSchema } },
      description: 'The settings',
    },
  },
});

const updateSettings = createRoute({
  method: 'put',
  path: '/settings',
  tags,
  security,
  middleware: [canConfigure] as const,
  summary: 'Change how close a reminder must be to count as due',
  request: {
    body: {
      content: { 'application/json': { schema: UpdateMaintenanceSettingsSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: MaintenanceSettingsResponseSchema } },
      description: 'Updated',
    },
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
  },
});

const planResponse = {
  content: { 'application/json': { schema: VehiclePlanResponseSchema } },
  description: "The vehicle's plan",
};

const getVehiclePlan = createRoute({
  method: 'get',
  path: '/vehicles/{vehicleId}/plan',
  tags,
  security,
  summary: 'The services one vehicle follows, where each rule comes from and its reminder',
  request: { params: VehicleParamSchema },
  responses: {
    200: planResponse,
    403: errorResponse('Role not allowed'),
    404: errorResponse('Vehicle or service not found'),
  },
});

const saveVehicleService = createRoute({
  method: 'put',
  path: '/vehicles/{vehicleId}/plan/{serviceTypeId}',
  tags,
  security,
  middleware: [canFollowUp] as const,
  summary: "Put a service on a vehicle or change how often it comes back for it",
  request: {
    params: VehicleServiceParamSchema,
    body: {
      content: { 'application/json': { schema: SaveVehicleServiceSchema } },
      required: true,
    },
  },
  responses: {
    200: planResponse,
    400: errorResponse('No interval, or a bad last service'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Vehicle or service not found'),
  },
});

const recordLastDone = createRoute({
  method: 'put',
  path: '/vehicles/{vehicleId}/plan/{serviceTypeId}/last-done',
  tags,
  security,
  middleware: [canFollowUp] as const,
  summary: 'Say when a service was last done on a vehicle, and schedule the next one',
  request: {
    params: VehicleServiceParamSchema,
    body: {
      content: { 'application/json': { schema: RecordLastDoneSchema } },
      required: true,
    },
  },
  responses: {
    200: planResponse,
    400: errorResponse('A bad last service'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Vehicle or service not found'),
    409: errorResponse('No rule applies to this service on this vehicle'),
  },
});

const excludeVehicleService = createRoute({
  method: 'delete',
  path: '/vehicles/{vehicleId}/plan/{serviceTypeId}',
  tags,
  security,
  middleware: [canFollowUp] as const,
  summary: 'Take a service off a vehicle, even when the shop has a rule for it',
  request: { params: VehicleServiceParamSchema },
  responses: {
    200: planResponse,
    403: errorResponse('Role not allowed'),
    404: errorResponse('Vehicle or service not found'),
  },
});

const restoreVehicleService = createRoute({
  method: 'post',
  path: '/vehicles/{vehicleId}/plan/{serviceTypeId}/restore',
  tags,
  security,
  middleware: [canFollowUp] as const,
  summary: 'Put back a service taken off a vehicle',
  request: { params: VehicleServiceParamSchema },
  responses: {
    200: planResponse,
    403: errorResponse('Role not allowed'),
    404: errorResponse('Vehicle or service not found'),
  },
});

export function createMaintenanceRoutes(
  dueService: MaintenanceDueService,
  planService: VehicleMaintenancePlanService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));
  routes.use('*', requireModule('maintenance'));

  routes.openapi(listDue, async (c) => {
    const page = await dueService.list(c.get('auth').shopId, c.req.valid('query'));
    return c.json(
      { success: true as const, data: { ...page, data: page.data.map(toMaintenanceDueDto) } },
      200
    );
  });

  routes.openapi(snoozeDue, async (c) => {
    const due = await dueService.snooze(
      c.get('auth').shopId,
      c.req.valid('param').id,
      c.req.valid('json').until
    );
    return c.json({ success: true as const, data: toMaintenanceDueDto(due) }, 200);
  });

  routes.openapi(dismissDue, async (c) => {
    await dueService.dismiss(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  routes.openapi(getSettings, async (c) => {
    const settings = await dueService.settings(c.get('auth').shopId);
    return c.json({ success: true as const, data: toMaintenanceSettingsDto(settings) }, 200);
  });

  routes.openapi(updateSettings, async (c) => {
    const settings = await dueService.updateWindows(c.get('auth').shopId, c.req.valid('json'));
    return c.json({ success: true as const, data: toMaintenanceSettingsDto(settings) }, 200);
  });

  routes.openapi(getVehiclePlan, async (c) => {
    const plan = await planService.get(c.get('auth').shopId, c.req.valid('param').vehicleId);
    return c.json({ success: true as const, data: toVehiclePlanDto(plan) }, 200);
  });

  routes.openapi(saveVehicleService, async (c) => {
    const { vehicleId, serviceTypeId } = c.req.valid('param');
    const plan = await planService.saveService(
      c.get('auth').shopId,
      vehicleId,
      serviceTypeId,
      c.req.valid('json')
    );
    return c.json({ success: true as const, data: toVehiclePlanDto(plan) }, 200);
  });

  routes.openapi(recordLastDone, async (c) => {
    const { vehicleId, serviceTypeId } = c.req.valid('param');
    const plan = await planService.recordLastDone(
      c.get('auth').shopId,
      vehicleId,
      serviceTypeId,
      c.req.valid('json').lastDone
    );
    return c.json({ success: true as const, data: toVehiclePlanDto(plan) }, 200);
  });

  routes.openapi(excludeVehicleService, async (c) => {
    const { vehicleId, serviceTypeId } = c.req.valid('param');
    const plan = await planService.excludeService(c.get('auth').shopId, vehicleId, serviceTypeId);
    return c.json({ success: true as const, data: toVehiclePlanDto(plan) }, 200);
  });

  routes.openapi(restoreVehicleService, async (c) => {
    const { vehicleId, serviceTypeId } = c.req.valid('param');
    const plan = await planService.restoreService(c.get('auth').shopId, vehicleId, serviceTypeId);
    return c.json({ success: true as const, data: toVehiclePlanDto(plan) }, 200);
  });

  return routes;
}
