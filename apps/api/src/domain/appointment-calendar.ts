import type { Appointment } from './appointment.js';
import type { ShopProfile } from './shop.js';

/** The shop confirms when a visit starts, not how long it takes; calendars need an end. */
const EVENT_DURATION_MS = 60 * 60 * 1000;

/** RFC 5545 §3.1: a line holds up to 75 octets, without its line break. */
const MAX_LINE_OCTETS = 75;

/**
 * A confirmed visit as an iCalendar file (RFC 5545) for the customer's phone. It carries only
 * the shop, the vehicle and the service: the file gets shared and synced, so no links, no
 * names of people and none of the free text written by them.
 */
export function renderAppointmentCalendar(
  appointment: Appointment & { scheduledAt: Date },
  shop: Pick<ShopProfile, 'name' | 'address'>,
  now: Date
): string {
  const { vehicle, serviceType, scheduledAt, createdAt, updatedAt } = appointment;
  const plate = vehicle.plate ? ` (${vehicle.plate})` : '';
  const description = [
    `Vehículo: ${vehicle.make} ${vehicle.model}${plate}`,
    ...(serviceType ? [`Servicio: ${serviceType.name}`] : []),
  ].join('\n');
  // The same UID with a higher SEQUENCE is what makes a calendar move the event it already has.
  const sequence = Math.floor((updatedAt.getTime() - createdAt.getTime()) / 1000);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CarStatus//Turnos//ES',
    'BEGIN:VEVENT',
    `UID:${appointment.id}@carstatus`,
    `SEQUENCE:${String(sequence)}`,
    `DTSTAMP:${toUtcStamp(now)}`,
    `LAST-MODIFIED:${toUtcStamp(updatedAt)}`,
    `DTSTART:${toUtcStamp(scheduledAt)}`,
    `DTEND:${toUtcStamp(new Date(scheduledAt.getTime() + EVENT_DURATION_MS))}`,
    `SUMMARY:${escapeText(`Turno en ${shop.name}`)}`,
    ...(shop.address ? [`LOCATION:${escapeText(shop.address)}`] : []),
    `DESCRIPTION:${escapeText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map((line) => `${foldLine(line)}\r\n`).join('');
}

/** "20261020T123000Z": in UTC, so every calendar shows it in its own timezone. */
function toUtcStamp(instant: Date): string {
  return instant.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');
}

/** Continues a long line on the next one, after a space, without splitting a character. */
function foldLine(line: string): string {
  let folded = '';
  let octets = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (octets + size > MAX_LINE_OCTETS) {
      folded += '\r\n ';
      octets = 1;
    }
    folded += character;
    octets += size;
  }
  return folded;
}
