import { appointmentSlotLabels } from './portal.constants';

import {
  hasWhatsAppNumber,
  usageUnitShortLabels,
  whatsAppLink,
  type TimelineStage,
} from '@/shared';
import type {
  MaintenanceDueStatus,
  PortalAppointment,
  PortalVehicle,
  PortalOrder,
  PortalRepair,
  PortalRepairStage,
  PortalUpcomingService,
  ServiceOrderStatus,
  UsageUnit,
} from '@/types/entities';

export type {
  AppointmentRequest,
  AppointmentSlot,
  AppointmentStatus,
  PortalAppointment,
  PortalAppointments,
  PortalOrder,
  PortalOverview,
  PortalRepair,
  PortalUpcomingService,
  PortalVehicle,
  PortalVehicleDetail,
  Photo,
  VehicleCodeSummary,
} from '@/types/entities';
export type { MaintenanceDueStatus, ServiceOrderStatus };

const numberFormat = new Intl.NumberFormat('es-AR');
const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' });

export function formatOdometer(value: number, unit: UsageUnit): string {
  return `${numberFormat.format(value)} ${usageUnitShortLabels[unit]}`;
}

export function formatDate(isoInstant: string): string {
  return dateFormat.format(new Date(isoInstant));
}

const shortDateFormat = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });

/** "21 oct": a step of the visit in progress, always this year or close to it. */
export function formatShortDate(isoInstant: string): string {
  return shortDateFormat.format(new Date(isoInstant)).replace('.', '');
}

/** "2027-04-14" → "14/04/2027", without moving it through a timezone. */
export function formatCalendarDate(day: string): string {
  return day.split('-').reverse().join('/');
}

/** "A los 55.000 km o el 14/04/2027": whichever comes first. */
export function describeDueTarget(service: PortalUpcomingService, unit: UsageUnit): string {
  const targets = [
    service.dueOdometer === null ? null : `a los ${formatOdometer(service.dueOdometer, unit)}`,
    service.dueDate === null ? null : `el ${formatCalendarDate(service.dueDate)}`,
  ].filter((target): target is string => target !== null);
  const text = targets.join(' o ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * The customer sees an amount only when the shop shows costs: what the stage's order cost, or
 * the estimate before it has one.
 */
export function toPortalTimelineStage(stage: PortalRepairStage): PortalRepairStage & TimelineStage {
  return {
    ...stage,
    finishedAt: stage.state === 'done' ? (stage.order?.finishedAt ?? null) : null,
    amount:
      stage.spent !== null
        ? { value: stage.spent, isEstimate: false }
        : stage.estimatedAmount === null
          ? null
          : { value: stage.estimatedAmount, isEstimate: true },
  };
}

/** "Etapa 2 de 5 · Reparación 01" for every order that is a stage, keyed by order id. */
export function stageLabelsOf(repairs: PortalRepair[]): Map<string, string> {
  const labels = new Map<string, string>();
  for (const repair of repairs) {
    repair.stages.forEach((stage, index) => {
      if (stage.order) {
        labels.set(
          stage.order.id,
          `Etapa ${String(index + 1)} de ${String(repair.stages.length)} · Reparación ${String(repair.number).padStart(2, '0')}`
        );
      }
    });
  }
  return labels;
}

/** Repairs newest first: the ones still in the shop go on top, finished ones below. */
export function splitRepairs(repairs: PortalRepair[]) {
  return {
    open: repairs.filter((repair) => repair.status !== 'finished'),
    finished: repairs.filter((repair) => repair.status === 'finished'),
  };
}

/** Visits newest first; the current one is still in the shop or waiting to be picked up. */
export function splitOrders(orders: PortalOrder[], currentOrderId: string | null) {
  return {
    current: orders.find((order) => order.id === currentOrderId) ?? null,
    past: orders.filter((order) => order.id !== currentOrderId),
  };
}

/**
 * When the visit reached each step of `progressSteps`: dropped off, ready and picked up. The
 * work itself has no date of its own.
 */
export function progressDatesOf(
  order: Pick<PortalOrder, 'openedAt' | 'finishedAt' | 'deliveredAt'>
): (string | null)[] {
  return [order.openedAt, null, order.finishedAt, order.deliveredAt];
}

/**
 * Where a visit stands on the four steps a customer cares about. Waiting for parts is still
 * the repair step; a delivered visit has every step done.
 */
export function progressStepOf(status: ServiceOrderStatus): number {
  switch (status) {
    case 'received':
      return 0;
    case 'in_progress':
    case 'waiting_parts':
      return 1;
    case 'finished':
      return 2;
    case 'delivered':
    case 'cancelled':
      return 3;
  }
}

const dayFormat = new Intl.DateTimeFormat('es-AR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const timeFormat = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** "martes 20 de octubre", from a "YYYY-MM-DD" day without moving it through a timezone. */
export function formatDay(day: string): string {
  return dayFormat.format(new Date(`${day}T12:00:00`));
}

/** When the visit is: the confirmed time, or the day and part of it the customer asked for. */
export function describeAppointmentTime(
  appointment: Pick<PortalAppointment, 'scheduledAt' | 'preferredDate' | 'preferredSlot'>
): string {
  if (appointment.scheduledAt) {
    const instant = new Date(appointment.scheduledAt);
    return `${capitalize(dayFormat.format(instant))}, ${timeFormat.format(instant)} h`;
  }
  return `${capitalize(formatDay(appointment.preferredDate))}, ${appointmentSlotLabels[appointment.preferredSlot].toLowerCase()}`;
}

/**
 * Waiting for the shop, or confirmed for later: what the customer has coming, and what they
 * can still cancel.
 */
export function isStillAhead(
  appointment: Pick<PortalAppointment, 'status' | 'scheduledAt'>,
  now: Date
): boolean {
  if (appointment.status === 'requested') {
    return true;
  }
  return (
    appointment.status === 'confirmed' &&
    appointment.scheduledAt !== null &&
    new Date(appointment.scheduledAt) > now
  );
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * A WhatsApp chat with the shop, the greeting written: who writes and, from a vehicle's page,
 * about which one. Null when the shop's phone has no WhatsApp (a landline, or none).
 */
export function shopWhatsAppLink(
  phone: string | null,
  customerName: string,
  vehicle?: Pick<PortalVehicle, 'make' | 'model' | 'plate'>
): string | null {
  if (!hasWhatsAppNumber(phone)) {
    return null;
  }
  const about = vehicle
    ? ` Te escribo por el ${vehicle.make} ${vehicle.model}${vehicle.plate ? ` (${vehicle.plate})` : ''}.`
    : '';
  return whatsAppLink(phone, `Hola, soy ${customerName}.${about}`);
}
