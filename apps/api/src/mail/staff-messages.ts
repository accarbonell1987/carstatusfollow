import type { MailMessage } from './mailer.js';
import { escapeHtml } from './messages.js';

// Read by the shop's owner, in Spanish like the rest of the UI.

export interface RegisteredVehicle {
  shopName: string;
  vehicle: { make: string; model: string; year: number | null; plate: string | null };
  customerName: string;
  registeredBy: string;
  photoCount: number;
}

/**
 * Tells the owner a vehicle came in for the first time. No photo inside: stored photos are
 * shown through links that expire, and an email is read days later.
 */
export function vehicleRegisteredMessage(to: string, news: RegisteredVehicle): MailMessage {
  const { vehicle } = news;
  const name = [vehicle.make, vehicle.model, vehicle.year?.toString()].filter(Boolean).join(' ');
  const subject = `Vehículo nuevo: ${name}${vehicle.plate ? ` ${vehicle.plate}` : ''}`;
  const details: [string, string][] = [
    ['Vehículo', name],
    ['Patente', vehicle.plate ?? 'Sin patente'],
    ['Cliente', news.customerName],
    ['Lo cargó', news.registeredBy],
    ['Fotos', String(news.photoCount)],
  ];
  const intro = `Se cargó un vehículo nuevo en ${news.shopName}.`;
  const text = [intro, '', ...details.map(([label, value]) => `${label}: ${value}`)].join('\n');
  const html = [
    `<p>${escapeHtml(intro)}</p>`,
    '<table style="font-size:14px">',
    ...details.map(
      ([label, value]) =>
        `<tr><td style="padding-right:12px"><strong>${label}</strong></td><td>${escapeHtml(value)}</td></tr>`
    ),
    '</table>',
  ].join('\n');
  return { to, subject, text, html, senderName: 'CarStatus' };
}
