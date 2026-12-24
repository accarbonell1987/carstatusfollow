import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi';

import { createApiRouter } from '../../lib/create-api-router.js';
import { errorResponse, IdParamSchema } from '../../lib/shared-schemas.js';
import { requirePortalSession, type PortalEnv } from '../../middleware/require-portal-session.js';
import type { AppointmentService } from '../../services/appointment.service.js';
import type { PortalAccessService } from '../../services/portal-access.service.js';
import {
  PortalAppointmentResponseSchema,
  PortalAppointmentsResponseSchema,
  RequestAppointmentSchema,
  toCustomerAppointmentsDto,
  toPortalAppointmentDto,
} from '../appointments/appointments.schemas.js';

const tags = ['Customer portal'];
const security = [{ portalToken: [] }];

const listAppointments = createRoute({
  method: 'get',
  path: '/',
  tags,
  security,
  summary: 'The customer appointments, newest first, and the days they can ask for',
  responses: {
    200: {
      content: { 'application/json': { schema: PortalAppointmentsResponseSchema } },
      description: 'The appointments',
    },
    401: errorResponse('Not signed in'),
  },
});

const requestAppointment = createRoute({
  method: 'post',
  path: '/',
  tags,
  security,
  summary: 'Ask the shop for a visit on a day and part of the day',
  request: {
    body: {
      content: { 'application/json': { schema: RequestAppointmentSchema } },
      required: true,
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: PortalAppointmentResponseSchema } },
      description: 'The request, waiting for the shop',
    },
    400: errorResponse('Day out of range'),
    401: errorResponse('Not signed in'),
    404: errorResponse('Not one of their vehicles, or no such service'),
    409: errorResponse('Too many open requests'),
  },
});

const cancelAppointment = createRoute({
  method: 'post',
  path: '/{id}/cancel',
  tags,
  security,
  summary: 'Cancel a request or a confirmed visit that is still ahead',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'application/json': { schema: PortalAppointmentResponseSchema } },
      description: 'Cancelled',
    },
    401: errorResponse('Not signed in'),
    404: errorResponse('Not one of their appointments'),
    409: errorResponse('Already declined, cancelled or held'),
  },
});

const getCalendar = createRoute({
  method: 'get',
  path: '/{id}/calendar.ics',
  tags,
  security,
  summary: 'A confirmed visit still ahead, as a file for the calendar of the phone',
  request: { params: IdParamSchema },
  responses: {
    200: {
      content: { 'text/calendar': { schema: z.string() } },
      description: 'The iCalendar file',
    },
    401: errorResponse('Not signed in'),
    404: errorResponse('Not one of their appointments'),
    409: errorResponse('Not confirmed, or already held'),
  },
});

/** Appointments from the customer's side, signed in with a portal session. */
export function createPortalAppointmentRoutes(
  portalAccess: PortalAccessService,
  appointmentService: AppointmentService
): OpenAPIHono<PortalEnv> {
  const routes = createApiRouter<PortalEnv>();

  routes.use('*', requirePortalSession(portalAccess));

  routes.openapi(listAppointments, async (c) => {
    const result = await appointmentService.listForCustomer(c.get('portal'));
    return c.json({ success: true as const, data: toCustomerAppointmentsDto(result) }, 200);
  });

  routes.openapi(requestAppointment, async (c) => {
    const { vehicleId, serviceTypeId, reason, preferredDate, preferredSlot } = c.req.valid('json');
    const appointment = await appointmentService.request(c.get('portal'), {
      vehicleId,
      serviceTypeId: serviceTypeId ?? null,
      reason: reason ?? null,
      preferredDate,
      preferredSlot,
    });
    return c.json({ success: true as const, data: toPortalAppointmentDto(appointment) }, 201);
  });

  routes.openapi(cancelAppointment, async (c) => {
    const appointment = await appointmentService.cancel(c.get('portal'), c.req.valid('param').id);
    return c.json({ success: true as const, data: toPortalAppointmentDto(appointment) }, 200);
  });

  routes.openapi(getCalendar, async (c) => {
    const calendar = await appointmentService.renderCalendar(
      c.get('portal'),
      c.req.valid('param').id
    );
    return c.body(calendar, 200, {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="turno.ics"',
    });
  });

  return routes;
}
