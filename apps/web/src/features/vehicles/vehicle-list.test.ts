import { describe, expect, it } from 'vitest';

import {
  describeStanding,
  describeTimeAgo,
  describeVehicleMeta,
  hasVehicleFilters,
  monthsBefore,
  NO_VEHICLE_FILTERS,
  toVehicleFilterParams,
} from './vehicle-list';
import type { Vehicle } from './vehicles.types';

const now = new Date('2026-10-23T15:00:00Z');

const vehicle = (activity: Vehicle['activity']): Vehicle => ({
  id: 'vehicle-1',
  customerId: 'customer-1',
  customer: { id: 'customer-1', name: 'Ana', phone: null },
  type: 'car',
  make: 'Toyota',
  model: 'Corolla',
  year: 2018,
  plate: 'ABC123',
  vin: null,
  color: null,
  usageUnit: 'km',
  currentOdometer: 84300,
  notes: null,
  activity,
  createdAt: '2025-06-01T12:00:00Z',
  updatedAt: '2025-06-01T12:00:00Z',
});

describe('toVehicleFilterParams', () => {
  it('adds nothing while every filter is off', () => {
    expect(toVehicleFilterParams(NO_VEHICLE_FILTERS, now)).toEqual({});
    expect(hasVehicleFilters(NO_VEHICLE_FILTERS)).toBe(false);
  });

  it('turns each switch into the parameter the API reads', () => {
    const params = toVehicleFilterParams(
      { type: 'motorcycle', inShop: true, serviceDue: true, idle: true },
      now
    );

    expect(params).toMatchObject({ type: 'motorcycle', inShop: 'true', serviceDue: 'true' });
    expect(params['idleSince']?.slice(0, 10)).toBe('2026-04-23');
  });
});

describe('monthsBefore', () => {
  it('lands on the last day of a shorter month', () => {
    expect(monthsBefore(new Date(2026, 7, 31), 6).getDate()).toBe(28);
  });
});

describe('describeTimeAgo', () => {
  it('reads in round words', () => {
    expect(describeTimeAgo('2026-10-23T10:00:00Z', now)).toBe('Hoy');
    expect(describeTimeAgo('2026-10-22T10:00:00Z', now)).toBe('Ayer');
    expect(describeTimeAgo('2026-10-13T10:00:00Z', now)).toBe('Hace 10 días');
    expect(describeTimeAgo('2026-07-20T10:00:00Z', now)).toBe('Hace 3 meses');
    expect(describeTimeAgo('2024-09-01T10:00:00Z', now)).toBe('Hace 2 años');
  });
});

describe('describeStanding', () => {
  it('names the order a vehicle is at the shop for', () => {
    const standing = describeStanding(
      vehicle({
        lastVisitAt: '2026-10-20T10:00:00Z',
        openOrder: { id: 'order-1', number: 42, status: 'waiting_parts' },
      }),
      now
    );

    expect(standing).toEqual({ label: 'En el taller · Esperando repuestos', tone: 'warning' });
  });

  it('says when it last came, and warns once it has been away too long', () => {
    expect(
      describeStanding(vehicle({ lastVisitAt: '2026-10-13T10:00:00Z', openOrder: null }), now)
    ).toEqual({ label: 'Última visita: hace 10 días', tone: 'neutral' });
    expect(
      describeStanding(vehicle({ lastVisitAt: '2025-12-01T10:00:00Z', openOrder: null }), now).tone
    ).toBe('warning');
    expect(describeStanding(vehicle({ lastVisitAt: null, openOrder: null }), now).label).toBe(
      'Sin visitas'
    );
  });
});

describe('describeVehicleMeta', () => {
  it('names the type, the color and the last visit', () => {
    const meta = describeVehicleMeta({
      ...vehicle({ lastVisitAt: '2026-10-21T15:00:00Z', openOrder: null }),
      color: 'Gris ',
    });
    expect(meta).toBe('Auto · Gris · últ. visita 21 oct 2026');
  });

  it('leaves out what the vehicle does not have', () => {
    expect(describeVehicleMeta(vehicle({ lastVisitAt: null, openOrder: null }))).toBe('Auto');
  });
});
