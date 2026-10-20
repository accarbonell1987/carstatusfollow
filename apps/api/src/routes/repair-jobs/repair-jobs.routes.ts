import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import {
  DeletedResponseSchema,
  errorResponse,
  IdParamSchema,
  toChanges,
} from '../../lib/shared-schemas.js';
import {
  requireAuth,
  requireModule,
  requireRole,
  type AuthEnv,
} from '../../middleware/require-auth.js';
import type { AuthService } from '../../services/auth.service.js';
import type { RepairJobService } from '../../services/repair-job.service.js';

import {
  AddStageSchema,
  OpenRepairJobSchema,
  RepairJobPageResponseSchema,
  RepairJobQuerySchema,
  RepairJobResponseSchema,
  ReorderStagesSchema,
  StageOrderSchema,
  StageParamsSchema,
  toRepairJobDto,
  UpdateRepairJobSchema,
  UpdateStageSchema,
} from './repair-jobs.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Repair jobs'];

// The front desk plans repairs and opens their orders, as it opens orders; mechanics see them
// and move the orders on the board. Deleting and unlinking orders is the owner's call.
const canPlan = requireRole('front_desk');
const canDelete = requireRole('owner');

const jobResponse = (description: string) => ({
  content: { 'application/json': { schema: RepairJobResponseSchema } },
  description,
});

const jsonBody = <T>(schema: T) => ({
  content: { 'application/json': { schema } },
  required: true,
});

const listJobs = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'List repairs, newest first; search by number, title, plate, vehicle or customer',
  request: { query: RepairJobQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: RepairJobPageResponseSchema } },
      description: 'A page of repairs with their stages, progress and costs',
    },
    401: errorResponse('Not signed in'),
  },
});

// `/filter` is the path @core/core's CrudService.filter() calls.
const filterJobs = createRoute({ ...listJobs, path: '/filter' });

const getJob = createRoute({
  method: 'get',
  path: '/{id}',
  tags,
  security,
  summary: 'Get a repair with its stages, progress and costs',
  request: { params: IdParamSchema },
  responses: { 200: jobResponse('The repair'), 404: errorResponse('Not found') },
});

const openJob = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  middleware: [canPlan] as const,
  summary: 'Open a repair for a vehicle with its planned stages',
  request: { body: jsonBody(OpenRepairJobSchema) },
  responses: {
    201: jobResponse('Opened'),
    400: errorResponse('Validation error'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Vehicle not found'),
  },
});

const updateJob = createRoute({
  method: 'put',
  path: '/{id}',
  tags,
  security,
  middleware: [canPlan] as const,
  summary: 'Edit, pause with a reason, resume, cancel or reopen; omitted fields keep their value',
  request: { params: IdParamSchema, body: jsonBody(UpdateRepairJobSchema) },
  responses: {
    200: jobResponse('Updated'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('The repair is cancelled'),
  },
});

const deleteJob = createRoute({
  method: 'delete',
  path: '/{id}',
  tags,
  security,
  middleware: [canDelete] as const,
  summary: 'Delete a repair none of whose stages has an order',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: DeletedResponseSchema } },
      description: 'Deleted',
    },
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('Stages have orders'),
  },
});

const addStage = createRoute({
  method: 'post',
  path: '/{id}/stages',
  tags,
  security,
  middleware: [canPlan] as const,
  summary: 'Add a stage after the last one',
  request: { params: IdParamSchema, body: jsonBody(AddStageSchema) },
  responses: {
    201: jobResponse('The repair with the new stage'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('The repair is cancelled or has every stage it can'),
  },
});

const reorderStages = createRoute({
  method: 'post',
  path: '/{id}/stages/reorder',
  tags,
  security,
  middleware: [canPlan] as const,
  summary: 'Put the stages in a new order; list every stage once',
  request: { params: IdParamSchema, body: jsonBody(ReorderStagesSchema) },
  responses: {
    200: jobResponse('The repair with its stages in the new order'),
    400: errorResponse('The list is not the repair stages'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('The repair is cancelled'),
  },
});

const updateStage = createRoute({
  method: 'put',
  path: '/{id}/stages/{stageId}',
  tags,
  security,
  middleware: [canPlan] as const,
  summary: 'Edit or skip a stage; omitted fields keep their value',
  request: { params: StageParamsSchema, body: jsonBody(UpdateStageSchema) },
  responses: {
    200: jobResponse('The repair with the updated stage'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('The repair is cancelled, or the stage has an order and cannot be skipped'),
  },
});

const deleteStage = createRoute({
  method: 'delete',
  path: '/{id}/stages/{stageId}',
  tags,
  security,
  middleware: [canPlan] as const,
  summary: 'Delete a stage without an order; a repair keeps at least one',
  request: { params: StageParamsSchema },
  responses: {
    200: jobResponse('The repair without the stage'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('The stage has an order, or it is the last one'),
  },
});

const setStageOrder = createRoute({
  method: 'post',
  path: '/{id}/stages/{stageId}/order',
  tags,
  security,
  middleware: [canPlan] as const,
  summary: 'Open an order for the stage, or link one opened before with serviceOrderId',
  request: { params: StageParamsSchema, body: jsonBody(StageOrderSchema) },
  responses: {
    201: jobResponse('The repair with the stage order'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Repair, stage or order not found'),
    409: errorResponse('The stage has an order, or the order is taken or for another vehicle'),
  },
});

const unlinkStageOrder = createRoute({
  method: 'delete',
  path: '/{id}/stages/{stageId}/order',
  tags,
  security,
  middleware: [canDelete] as const,
  summary: 'Unlink the stage order; the order itself stays',
  request: { params: StageParamsSchema },
  responses: {
    200: jobResponse('The repair with the stage pending again'),
    403: errorResponse('Role not allowed'),
    404: errorResponse('Not found'),
    409: errorResponse('The repair is cancelled'),
  },
});

export function createRepairJobRoutes(
  repairJobService: RepairJobService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));
  routes.use('*', requireModule('repairs'));

  const list: Parameters<typeof routes.openapi<typeof listJobs>>[1] = async (c) => {
    const page = await repairJobService.list(c.get('auth').shopId, c.req.valid('query'));
    return c.json(
      { success: true as const, data: { ...page, data: page.data.map(toRepairJobDto) } },
      200
    );
  };
  routes.openapi(listJobs, list);
  routes.openapi(filterJobs, list);

  routes.openapi(getJob, async (c) => {
    const job = await repairJobService.get(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: toRepairJobDto(job) }, 200);
  });

  routes.openapi(openJob, async (c) => {
    const job = await repairJobService.open(c.get('auth').shopId, c.req.valid('json'));
    return c.json({ success: true as const, data: toRepairJobDto(job) }, 201);
  });

  routes.openapi(updateJob, async (c) => {
    const job = await repairJobService.update(
      c.get('auth').shopId,
      c.req.valid('param').id,
      toChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toRepairJobDto(job) }, 200);
  });

  routes.openapi(deleteJob, async (c) => {
    await repairJobService.delete(c.get('auth').shopId, c.req.valid('param').id);
    return c.json({ success: true as const, data: { deleted: true as const } }, 200);
  });

  routes.openapi(addStage, async (c) => {
    const job = await repairJobService.addStage(
      c.get('auth').shopId,
      c.req.valid('param').id,
      c.req.valid('json')
    );
    return c.json({ success: true as const, data: toRepairJobDto(job) }, 201);
  });

  routes.openapi(reorderStages, async (c) => {
    const job = await repairJobService.reorderStages(
      c.get('auth').shopId,
      c.req.valid('param').id,
      c.req.valid('json').stageIds
    );
    return c.json({ success: true as const, data: toRepairJobDto(job) }, 200);
  });

  routes.openapi(updateStage, async (c) => {
    const { id, stageId } = c.req.valid('param');
    const job = await repairJobService.updateStage(
      c.get('auth').shopId,
      id,
      stageId,
      toChanges(c.req.valid('json'))
    );
    return c.json({ success: true as const, data: toRepairJobDto(job) }, 200);
  });

  routes.openapi(deleteStage, async (c) => {
    const { id, stageId } = c.req.valid('param');
    const job = await repairJobService.deleteStage(c.get('auth').shopId, id, stageId);
    return c.json({ success: true as const, data: toRepairJobDto(job) }, 200);
  });

  routes.openapi(setStageOrder, async (c) => {
    const { id, stageId } = c.req.valid('param');
    const { serviceOrderId, odometerIn } = c.req.valid('json');
    const shopId = c.get('auth').shopId;
    const job = serviceOrderId
      ? await repairJobService.linkStageOrder(shopId, id, stageId, serviceOrderId)
      : await repairJobService.openStageOrder(shopId, id, stageId, {
          odometerIn: odometerIn ?? null,
        });
    return c.json({ success: true as const, data: toRepairJobDto(job) }, 201);
  });

  routes.openapi(unlinkStageOrder, async (c) => {
    const { id, stageId } = c.req.valid('param');
    const job = await repairJobService.unlinkStageOrder(c.get('auth').shopId, id, stageId);
    return c.json({ success: true as const, data: toRepairJobDto(job) }, 200);
  });

  return routes;
}
