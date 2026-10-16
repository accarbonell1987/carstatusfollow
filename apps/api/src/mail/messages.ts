import type { Appointment, AppointmentSlot } from '../domain/appointment.js';
import type { RepairJob } from '../domain/repair-job.js';
import type { ServiceOrder, ServiceOrderStatus } from '../domain/service-order.js';
import { formatMoney } from '../lib/money.js';

import type { MailMessage } from './mailer.js';

// Customers read these, so the copy is Spanish like the web UI (see the project CLAUDE.md).

export interface CustomerMessageContext {
  shopName: string;
  customerName: string;
  /** A portal link that signs the customer in. */
  portalUrl: string;
}

type Recipient = Pick<MailMessage, 'to'>;

/** The answer to "send me the link" from the QR sticker page. */
export function portalLinkMessage(
  { shopName, customerName, portalUrl }: CustomerMessageContext,
  { to }: Recipient
): MailMessage {
  const lines = [
    `Hola ${customerName}:`,
    `Este es tu acceso al historial de tus vehículos en ${shopName}. Ahí ves el estado de cada visita, lo que se hizo y los próximos services.`,
  ];
  return compose({
    to,
    subject: `Tu acceso a ${shopName}`,
    lines,
    action: { label: 'Ver mis vehículos', url: portalUrl },
    footer: `Si no lo pediste, ignorá este email. El link vence en unos días; después pedí uno nuevo desde el QR o al taller.`,
  });
}

/** Statuses worth an email: the customer is waiting on the work, not at the counter. */
export type NotifiedOrderStatus = Extract<
  ServiceOrderStatus,
  'in_progress' | 'waiting_parts' | 'finished'
>;

export function isNotifiedStatus(status: ServiceOrderStatus): status is NotifiedOrderStatus {
  return status === 'in_progress' || status === 'waiting_parts' || status === 'finished';
}

type OrderForMessage = Pick<ServiceOrder, 'number' | 'total'> & {
  status: NotifiedOrderStatus;
  vehicle: Pick<ServiceOrder['vehicle'], 'make' | 'model' | 'plate'>;
};

const statusCopy: Record<NotifiedOrderStatus, { subject: string; line: string }> = {
  in_progress: {
    subject: 'Estamos trabajando en tu {vehicle}',
    line: 'Empezamos a trabajar en tu {vehicle}.',
  },
  waiting_parts: {
    subject: 'Tu {vehicle} está esperando repuestos',
    line: 'Tu {vehicle} está esperando repuestos. Te avisamos apenas sigamos.',
  },
  finished: {
    subject: 'Tu {vehicle} está listo para retirar',
    line: 'Tu {vehicle} está listo. Podés pasar a retirarlo cuando quieras.',
  },
};

export function orderStatusMessage(
  { shopName, customerName, portalUrl }: CustomerMessageContext,
  { to }: Recipient,
  order: OrderForMessage,
  currency: string
): MailMessage {
  const vehicle = `${order.vehicle.make} ${order.vehicle.model}`;
  const copy = statusCopy[order.status];
  const lines = [`Hola ${customerName}:`, copy.line.replace('{vehicle}', describeVehicle(order))];
  if (order.status === 'finished' && order.total > 0) {
    lines.push(
      `El total de la orden #${String(order.number)} es ${formatMoney(order.total, currency)}.`
    );
  }
  return compose({
    to,
    subject: `${copy.subject.replace('{vehicle}', vehicle)} · ${shopName}`,
    lines,
    action: { label: 'Ver el detalle', url: portalUrl },
    footer: `${shopName} te escribe porque aceptaste recibir avisos. Si no los querés más, avisale al taller.`,
  });
}

/**
 * A status change on an order that is a stage of a repair. It replaces the plain order email,
 * so the customer reads where the whole job stands and not only this visit.
 */
export function repairStageMessage(
  { shopName, customerName, portalUrl }: CustomerMessageContext,
  { to }: Recipient,
  job: Pick<
    RepairJob,
    'title' | 'status' | 'stages' | 'progress' | 'currentStageId' | 'costs' | 'areCostsVisible'
  > & { vehicle: Pick<RepairJob['vehicle'], 'make' | 'model' | 'plate'> },
  stageId: string,
  status: NotifiedOrderStatus,
  currency: string
): MailMessage {
  const index = job.stages.findIndex((stage) => stage.id === stageId);
  const stage = job.stages[index];
  const vehicle = describeVehicle(job);
  const shortVehicle = `${job.vehicle.make} ${job.vehicle.model}`;
  const position = `la etapa ${String(index + 1)} de ${String(job.stages.length)}`;
  const stageName = stage ? `${position}: ${stage.title}` : position;
  const progress = `Van ${String(job.progress.done)} de ${String(job.progress.total)} etapas hechas.`;
  const lines = [`Hola ${customerName}:`];
  let subject: string;

  if (status === 'finished' && job.status === 'finished') {
    subject = `Tu ${shortVehicle} está listo para retirar`;
    lines.push(
      `Terminamos la reparación de tu ${vehicle} (${job.title}). Podés pasar a retirarlo cuando quieras.`
    );
    if (job.areCostsVisible && job.costs.spent > 0) {
      lines.push(`El total de la reparación es ${formatMoney(job.costs.spent, currency)}.`);
    }
  } else if (status === 'finished') {
    subject = `Avanza la reparación de tu ${shortVehicle}`;
    lines.push(`Terminamos ${stageName}.`, progress);
    const next = job.stages.find((candidate) => candidate.id === job.currentStageId);
    if (next) {
      lines.push(
        next.isExternal
          ? `Sigue: ${next.title}. Esta etapa se hace afuera del taller.`
          : `Sigue: ${next.title}.`
      );
    }
  } else if (status === 'waiting_parts') {
    subject = `La reparación de tu ${shortVehicle} espera repuestos`;
    lines.push(
      `En ${stageName} estamos esperando repuestos. Te avisamos apenas sigamos.`,
      progress
    );
  } else {
    subject = `Empezamos una etapa de la reparación de tu ${shortVehicle}`;
    lines.push(`Empezamos ${stageName}.`, progress);
    if (stage?.customerNote) {
      lines.push(stage.customerNote);
    }
  }

  return compose({
    to,
    subject: `${subject} · ${shopName}`,
    lines,
    action: { label: 'Ver la reparación', url: portalUrl },
    footer: `${shopName} te escribe porque aceptaste recibir avisos. Si no los querés más, avisale al taller.`,
  });
}

/** Answers that reach the customer: the shop confirmed a time, or cannot take the visit. */
export type AnsweredAppointment = Pick<
  Appointment,
  'vehicle' | 'preferredDate' | 'preferredSlot' | 'scheduledAt' | 'shopMessage'
> & { status: 'confirmed' | 'declined' };

const slotCopy: Record<AppointmentSlot, string> = {
  morning: 'a la mañana',
  afternoon: 'a la tarde',
};

export function appointmentAnsweredMessage(
  { shopName, customerName, portalUrl }: CustomerMessageContext,
  { to }: Recipient,
  appointment: AnsweredAppointment,
  timezone: string
): MailMessage {
  const vehicle = describeVehicle(appointment);
  const lines = [`Hola ${customerName}:`];
  let subject: string;
  if (appointment.status === 'confirmed' && appointment.scheduledAt) {
    subject = `Turno confirmado para el ${formatDay(appointment.scheduledAt, timezone)}`;
    lines.push(
      `Te esperamos el ${formatDay(appointment.scheduledAt, timezone)} a las ${formatTime(appointment.scheduledAt, timezone)} con tu ${vehicle}.`
    );
  } else {
    subject = 'No podemos darte el turno que pediste';
    const when = appointment.scheduledAt
      ? `el ${formatDay(appointment.scheduledAt, timezone)} a las ${formatTime(appointment.scheduledAt, timezone)}`
      : `el ${formatDay(new Date(`${appointment.preferredDate}T12:00:00Z`), 'UTC')} ${slotCopy[appointment.preferredSlot]}`;
    lines.push(`No vamos a poder recibir tu ${vehicle} ${when}.`);
  }
  if (appointment.shopMessage) {
    lines.push(`Mensaje del taller: ${appointment.shopMessage}`);
  }
  if (appointment.status === 'declined') {
    lines.push('Si querés, pedí otro día desde el portal.');
  }
  return compose({
    to,
    subject: `${subject} · ${shopName}`,
    lines,
    action: { label: 'Ver mis turnos', url: portalUrl },
    footer: `Te escribimos por el turno que pediste en el portal de ${shopName}.`,
  });
}

function formatDay(instant: Date, timezone: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: timezone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(instant);
}

function formatTime(instant: Date, timezone: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant);
}

function describeVehicle({
  vehicle,
}: {
  vehicle: Pick<ServiceOrder['vehicle'], 'make' | 'model' | 'plate'>;
}): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  return vehicle.plate ? `${name} patente ${vehicle.plate}` : name;
}

interface Composition {
  to: string;
  subject: string;
  lines: string[];
  action: { label: string; url: string };
  footer: string;
}

/** The same content as plain text and as minimal HTML with one button. */
function compose({ to, subject, lines, action, footer }: Composition): MailMessage {
  const text = [...lines, `${action.label}: ${action.url}`, footer].join('\n\n');
  const paragraphs = lines.map((line) => `<p style="margin:0 0 16px">${escapeHtml(line)}</p>`);
  const html = `<!doctype html>
<html lang="es"><body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,sans-serif;color:#18181b">
<div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:8px;padding:24px;font-size:15px;line-height:1.5">
${paragraphs.join('\n')}
<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="background:#18181b;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;display:inline-block">${escapeHtml(action.label)}</a></p>
<p style="margin:0;color:#71717a;font-size:13px">${escapeHtml(footer)}</p>
</div></body></html>`;
  return { to, subject, text, html };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
