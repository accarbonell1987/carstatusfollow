import { describe, expect, it } from 'vitest';

import { renderAppointmentCalendar } from './appointment-calendar.js';

const now = new Date('2026-10-16T10:00:00Z');

const appointment: Parameters<typeof renderAppointmentCalendar>[0] = {
  id: 'appointment-1',
  status: 'confirmed',
  customer: { id: 'customer-1', name: 'Ana Pérez', phone: '0981 555 111', email: 'ana@mail.test' },
  vehicle: { id: 'vehicle-1', make: 'Fiat', model: 'Cronos', plate: 'AB123CD' },
  serviceType: { id: 'service-1', name: 'Cambio de aceite' },
  reason: 'Llamar a Beto',
  preferredDate: '2026-10-20',
  preferredSlot: 'morning',
  scheduledAt: new Date('2026-10-20T12:30:00Z'),
  shopMessage: 'Mirá https://carstatus.test/portal/link/secret',
  createdAt: new Date('2026-10-15T12:00:00Z'),
  updatedAt: new Date('2026-10-15T12:01:30Z'),
};

const shop = { name: 'Taller A', address: 'Av. España 123' };

/** What a calendar reads: folded lines joined back. */
const linesOf = (calendar: string) => calendar.replaceAll('\r\n ', '').split('\r\n');

describe('renderAppointmentCalendar', () => {
  it('holds the UTC time, the shop, its address and the vehicle', () => {
    expect(linesOf(renderAppointmentCalendar(appointment, shop, now))).toEqual([
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//CarStatus//Turnos//ES',
      'BEGIN:VEVENT',
      'UID:appointment-1@carstatus',
      'SEQUENCE:90',
      'DTSTAMP:20261016T100000Z',
      'LAST-MODIFIED:20261015T120130Z',
      'DTSTART:20261020T123000Z',
      'DTEND:20261020T133000Z',
      'SUMMARY:Turno en Taller A',
      'LOCATION:Av. España 123',
      'DESCRIPTION:Vehículo: Fiat Cronos (AB123CD)\\nServicio: Cambio de aceite',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ]);
  });

  it('leaves out the address, the plate and the service when there are none', () => {
    const calendar = renderAppointmentCalendar(
      { ...appointment, serviceType: null, vehicle: { ...appointment.vehicle, plate: null } },
      { ...shop, address: null },
      now
    );

    expect(calendar).not.toContain('LOCATION');
    expect(linesOf(calendar)).toContain('DESCRIPTION:Vehículo: Fiat Cronos');
  });

  it('never carries links, people or what they wrote', () => {
    const calendar = linesOf(renderAppointmentCalendar(appointment, shop, now)).join('\n');

    for (const secret of ['http', 'Ana', 'ana@mail.test', '0981', 'Beto', 'customer-1']) {
      expect(calendar).not.toContain(secret);
    }
  });

  it('escapes commas, semicolons, backslashes and line breaks', () => {
    const calendar = renderAppointmentCalendar(
      appointment,
      { name: 'Pérez, Núñez; Hijos\\Cía', address: 'Calle 1\r\nBEGIN:VEVENT\nPiso 2' },
      now
    );

    expect(linesOf(calendar)).toContain('SUMMARY:Turno en Pérez\\, Núñez\\; Hijos\\\\Cía');
    expect(linesOf(calendar)).toContain('LOCATION:Calle 1\\nBEGIN:VEVENT\\nPiso 2');
  });

  it('folds long lines at 75 octets without breaking an accent or an emoji', () => {
    const name = 'ñandú 🚗 '.repeat(30);
    const calendar = renderAppointmentCalendar(appointment, { ...shop, name }, now);

    for (const line of calendar.split('\r\n')) {
      expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
      // Half an emoji does not survive the trip to bytes and back.
      expect(Buffer.from(line).toString()).toBe(line);
    }
    expect(linesOf(calendar)).toContain(`SUMMARY:Turno en ${name}`);
  });
});
