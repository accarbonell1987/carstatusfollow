import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import {
  requireAuth,
  requireModule,
  requireRole,
  type AuthEnv,
} from '../../middleware/require-auth.js';
import type { AppointmentService } from '../../services/appointment.service.js';
import type { AuthService } from '../../services/auth.service.js';

import {
  AppointmentPageResponseSchema,
  AppointmentQuerySchema,
  AppointmentResponseSchema,
  ConfirmAppointmentSchema,
  DeclineAppointmentSchema,
  toAppointmentDto,
} from './appointments.schemas.js';

const security = [{ bearerAuth: [] }];
const tags = ['Appointments'];

// The service advisor (front desk) and the owner answer the requests.
const canAnswer = requireRole('front_desk');

const listAppointments = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'Appointment requests and visits, by view',
  request: { query: AppointmentQuerySchema },
  responses: {
    200: {
      content: { 'application/json': { schema: AppointmentPageResponseSchema } },
      description: 'A page of appointments',
    },
    401: errorResponse('Not signed in'),
  },
});

const answerResponses = {
  200: {
    content: { 'application/json': { schema: AppointmentResponseSchema } },
    description: 'The appointment; the customer is emailed when they have an address',
  },
  403: errorResponse('Role not allowed'),
  404: errorResponse('Not found'),
  409: errorResponse('Already declined, cancelled or held'),
};

const confirmAppointment = createRoute({
  method: 'post',
  path: '/{id}/confirm',
  tags,
  security,
  middleware: [canAnswer] as const,
  summary: 'Confirm a request at an exact time, or move a confirmed visit',
  request: {
    params: IdParamSchema,
    body: {
      content: { 'application/json': { schema: ConfirmAppointmentSchema } },
      required: true,
    },
  },
  responses: { ...answerResponses, 400: errorResponse('The time has passed') },
});

const declineAppointment = createRoute({
  method: 'post',
  path: '/{id}/decline',
  tags,
  security,
  middleware: [canAnswer] as const,
  summary: 'Decline a request, or call off a confirmed visit',
  request: {
    params: IdParamSchema,
    body: {
      content: { 'application/json': { schema: DeclineAppointmentSchema } },
      required: true,
    },
  },
  responses: answerResponses,
});

export function createAppointmentRoutes(
  appointmentService: AppointmentService,
  authService: AuthService
): OpenAPIHono<AuthEnv> {
  const routes = createApiRouter<AuthEnv>();

  routes.use('*', requireAuth(authService));
  routes.use('*', requireModule('portal'));

  routes.openapi(listAppointments, async (c) => {
    const page = await appointmentService.list(c.get('auth').shopId, c.req.valid('query'));
    return c.json(
      { success: true as const, data: { ...page, data: page.data.map(toAppointmentDto) } },
      200
    );
  });

  routes.openapi(confirmAppointment, async (c) => {
    const { scheduledAt, message } = c.req.valid('json');
    const appointment = await appointmentService.confirm(
      c.get('auth').shopId,
      c.req.valid('param').id,
      { scheduledAt: new Date(scheduledAt), message: message ?? null }
    );
    return c.json({ success: true as const, data: toAppointmentDto(appointment) }, 200);
  });

  routes.openapi(declineAppointment, async (c) => {
    const appointment = await appointmentService.decline(
      c.get('auth').shopId,
      c.req.valid('param').id,
      c.req.valid('json').message ?? null
    );
    return c.json({ success: true as const, data: toAppointmentDto(appointment) }, 200);
  });

  return routes;
}
