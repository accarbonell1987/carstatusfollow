import type { ServiceOrder, ServiceOrderStatus } from '../domain/service-order.js';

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

function describeVehicle({ vehicle }: Pick<OrderForMessage, 'vehicle'>): string {
  const name = `${vehicle.make} ${vehicle.model}`;
  return vehicle.plate ? `${name} patente ${vehicle.plate}` : name;
}

function formatMoney(amount: number, currency: string): string {
  // Some ICU versions use narrow no-break spaces; plain spaces read the same everywhere.
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency })
    .format(amount)
    .replace(/\u202f/g, ' ');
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
