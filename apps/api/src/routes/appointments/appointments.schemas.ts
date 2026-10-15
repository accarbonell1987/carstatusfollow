import { z } from '@hono/zod-openapi';

import type { Appointment } from '../../domain/appointment.js';
import { BOOKING_HORIZON_DAYS } from '../../domain/appointment.js';
import { CalendarDateSchema, optionalText, pageSchema } from '../../lib/shared-schemas.js';
import type { CustomerAppointments } from '../../services/appointment.service.js';

const AppointmentStatusSchema = z.enum(['requested', 'confirmed', 'declined', 'cancelled']);
const AppointmentSlotSchema = z.enum(['morning', 'afternoon']);

const ShopMessageSchema = optionalText(500).openapi({
  description: 'Shown to the customer and sent in the email',
});

export const AppointmentQuerySchema = z.object({
  view: z.enum(['pending', 'upcoming', 'past']).default('pending').openapi({
    description:
      'pending: waiting for an answer. upcoming: confirmed for today or later. past: the rest.',
  }),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const AppointmentSchema = z
  .object({
    id: z.string(),
    status: AppointmentStatusSchema,
    customer: z.object({
      id: z.string(),
      name: z.string(),
      phone: z.string().nullable(),
      email: z.string().nullable(),
    }),
    vehicle: z.object({
      id: z.string(),
      make: z.string(),
      model: z.string(),
      plate: z.string().nullable(),
    }),
    serviceType: z.object({ id: z.string(), name: z.string() }).nullable(),
    reason: z.string().nullable(),
    preferredDate: z.string().openapi({ example: '2026-10-20' }),
    preferredSlot: AppointmentSlotSchema,
    scheduledAt: z.string().datetime().nullable(),
    shopMessage: z.string().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi('Appointment');

/** What the customer sees: the shop's own contact data of them is not theirs to read back. */
export const PortalAppointmentSchema = AppointmentSchema.omit({ customer: true }).openapi(
  'PortalAppointment'
);

export const ConfirmAppointmentSchema = z
  .object({
    scheduledAt: z.string().datetime({ offset: true }).openapi({
      example: '2026-10-20T09:00:00-03:00',
    }),
    message: ShopMessageSchema,
  })
  .openapi('ConfirmAppointment');

export const DeclineAppointmentSchema = z
  .object({ message: ShopMessageSchema })
  .openapi('DeclineAppointment');

export const RequestAppointmentSchema = z
  .object({
    vehicleId: z.string().min(1),
    serviceTypeId: z.string().min(1).nullable().optional(),
    reason: optionalText(500),
    preferredDate: CalendarDateSchema.openapi({
      description: `From tomorrow up to ${String(BOOKING_HORIZON_DAYS)} days ahead, in the shop calendar`,
    }),
    preferredSlot: AppointmentSlotSchema,
  })
  .openapi('RequestAppointment');

export const AppointmentResponseSchema = z
  .object({ success: z.literal(true), data: AppointmentSchema })
  .openapi('AppointmentResponse');

export const AppointmentPageResponseSchema = z
  .object({ success: z.literal(true), data: pageSchema(AppointmentSchema) })
  .openapi('AppointmentPageResponse');

export const PortalAppointmentResponseSchema = z
  .object({ success: z.literal(true), data: PortalAppointmentSchema })
  .openapi('PortalAppointmentResponse');

export const PortalAppointmentsResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      appointments: z.array(PortalAppointmentSchema),
      earliestDate: z.string(),
      latestDate: z.string(),
    }),
  })
  .openapi('PortalAppointmentsResponse');

export function toAppointmentDto(appointment: Appointment): z.infer<typeof AppointmentSchema> {
  return {
    ...appointment,
    scheduledAt: appointment.scheduledAt?.toISOString() ?? null,
    createdAt: appointment.createdAt.toISOString(),
    updatedAt: appointment.updatedAt.toISOString(),
  };
}

export function toPortalAppointmentDto(
  appointment: Appointment
): z.infer<typeof PortalAppointmentSchema> {
  const { customer: _customer, ...dto } = toAppointmentDto(appointment);
  return dto;
}

export function toCustomerAppointmentsDto({
  appointments,
  earliestDate,
  latestDate,
}: CustomerAppointments) {
  return { appointments: appointments.map(toPortalAppointmentDto), earliestDate, latestDate };
}
