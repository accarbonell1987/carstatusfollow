import { describe, expect, it, vi } from 'vitest';

import { createTestApp } from '../../test-support/create-test-app.js';

describe('GET /api/dashboard', () => {
  it('requires staff authentication and scopes the summary to the signed-in shop', async () => {
    const fixture = await createTestApp({ now: () => new Date('2026-10-15T02:00:00Z') });
    const owner = await fixture.signInAs('owner@shop-1.test');
    const other = await fixture.signInAs('owner@shop-2.test');
    const unauthenticated = await fixture.app.request('/api/dashboard');
    expect(unauthenticated.status).toBe(401);
    expect(unauthenticated.headers.get('content-type')).toContain('application/json');
    const crossOrigin = await fixture.app.request('/api/dashboard', {
      headers: { Origin: 'https://untrusted.example' },
    });
    expect(crossOrigin.headers.get('access-control-allow-origin')).toBeFalsy();
    const first = await owner('GET', '/api/dashboard');
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      success: true,
      data: {
        today: '2026-10-14',
        timezone: 'America/Argentina/Buenos_Aires',
        counts: {
          openOrders: 0,
          inProgressOrders: 0,
          waitingPartsOrders: 0,
          readyForDeliveryOrders: 0,
          todayAppointments: 0,
          pendingRequests: 0,
        },
        attention: [],
        appointments: [],
        repairs: [],
      },
    });
    expect((first.body.data as { generatedAt: string }).generatedAt).toBe(
      '2026-10-15T02:00:00.000Z'
    );
    expect((await other('GET', '/api/dashboard')).body.data).toMatchObject({
      counts: { openOrders: 0 },
      attention: [],
    });
  });

  it('keeps money and the agenda figures away from roles that may not see them', async () => {
    const fixture = await createTestApp({ now: () => new Date('2026-10-15T12:00:00Z') });
    const owner = await fixture.signInAs('owner@shop-1.test');
    const desk = await fixture.signInAs('desk@shop-1.test');
    const mechanic = await fixture.signInAs('mechanic@shop-1.test');
    interface Stats {
      stats: { weeks: { revenue: number | null }[] } & Record<
        'mix' | 'agenda' | 'maintenance' | 'workload',
        unknown
      >;
    }
    const ownerStats = ((await owner('GET', '/api/dashboard')).body.data as Stats).stats;
    const deskStats = ((await desk('GET', '/api/dashboard')).body.data as Stats).stats;
    const mechanicStats = ((await mechanic('GET', '/api/dashboard')).body.data as Stats).stats;
    expect(ownerStats.weeks).toHaveLength(8);
    expect(ownerStats.weeks[0]?.revenue).toBe(0);
    expect(ownerStats.mix).toEqual({ labor: 0, parts: 0 });
    expect(ownerStats.agenda).toHaveLength(7);
    expect(deskStats.weeks[0]?.revenue).toBeNull();
    expect(deskStats.mix).toBeNull();
    expect(deskStats.maintenance).toEqual({ overdue: 0, due: 0, upcoming: 0 });
    expect(mechanicStats.agenda).toBeNull();
    expect(mechanicStats.maintenance).toBeNull();
    expect(mechanicStats.workload).toHaveLength(4);
  });

  it('orders >40 tied cases deterministically, counts beyond limits and projects only DTO fields', async () => {
    const fixture = await createTestApp({ now: () => new Date('2026-10-15T12:00:00Z') });
    const owner = await fixture.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', {
      name: 'Ana',
      phone: 'private',
      email: 'private@example.test',
    });
    const customerId = (customer.body.data as { id: string }).id;
    const vehicle = await fixture.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Uno',
    });
    const vehicleId = (vehicle.body.data as { id: string }).id;
    const appointmentIds: string[] = [];
    const pendingIds: string[] = [];
    const orderIds: string[] = [];
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-15T12:00:00Z'));
    for (let index = 0; index < 45; index++) {
      const order = await fixture.serviceOrderRepository.create('shop-1', {
        customerId,
        vehicleId,
        complaint: null,
        odometerIn: null,
        notes: null,
      });
      await fixture.serviceOrderRepository.update('shop-1', order.id, { status: 'waiting_parts' });
      orderIds.push(order.id);
      const confirmed = await fixture.appointmentRepository.create('shop-1', {
        customerId,
        vehicleId,
        serviceTypeId: null,
        reason: null,
        preferredDate: '2026-10-15',
        preferredSlot: 'morning',
      });
      appointmentIds.push(confirmed.id);
      await fixture.appointmentRepository.answer('shop-1', confirmed.id, ['requested'], {
        status: 'confirmed',
        scheduledAt: new Date('2026-10-15T13:00:00Z'),
      });
      const pending = await fixture.appointmentRepository.create('shop-1', {
        customerId,
        vehicleId,
        serviceTypeId: null,
        reason: null,
        preferredDate: '2026-10-16',
        preferredSlot: 'morning',
      });
      pendingIds.push(pending.id);
    }
    const future = await fixture.appointmentRepository.create('shop-1', {
      customerId,
      vehicleId,
      serviceTypeId: null,
      reason: null,
      preferredDate: '2026-10-16',
      preferredSlot: 'morning',
    });
    await fixture.appointmentRepository.answer('shop-1', future.id, ['requested'], {
      status: 'confirmed',
      scheduledAt: new Date('2026-10-16T03:00:00Z'),
    });
    vi.useRealTimers();
    const response = await owner('GET', '/api/dashboard');
    expect(response.status).toBe(200);
    const data = response.body.data as {
      counts: {
        openOrders: number;
        waitingPartsOrders: number;
        pendingRequests: number;
        todayAppointments: number;
      };
      attention: { id: string; kind: string; customer: object; vehicle: object }[];
      appointments: { id: string; customer: object; vehicle: object }[];
    };
    expect(data.counts).toMatchObject({
      openOrders: 45,
      waitingPartsOrders: 45,
      pendingRequests: 45,
      todayAppointments: 45,
    });
    expect(data.attention.map(({ id }) => id)).toEqual(orderIds.sort().slice(0, 8));
    expect(data.appointments.map(({ id }) => id)).toEqual(appointmentIds.sort().slice(0, 8));
    expect(data.attention[0]?.customer).toEqual({ id: customerId, name: 'Ana' });
    expect(data.attention[0]?.vehicle).toEqual({
      id: vehicleId,
      make: 'Fiat',
      model: 'Uno',
      plate: null,
    });
    expect(data.appointments[0]?.customer).toEqual({ id: customerId, name: 'Ana' });
    expect(data.appointments[0]?.vehicle).toEqual({
      id: vehicleId,
      make: 'Fiat',
      model: 'Uno',
      plate: null,
    });
    expect(pendingIds).toHaveLength(45);
  });

  it('does not expose another shop’s orders and accepts every staff role', async () => {
    const fixture = await createTestApp({ now: () => new Date('2026-10-15T12:00:00Z') });
    const owner = await fixture.signInAs('owner@shop-1.test');
    const other = await fixture.signInAs('owner@shop-2.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana' });
    const customerId = (customer.body.data as { id: string }).id;
    const vehicle = await fixture.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Uno',
      plate: 'AB123CD',
    });
    const vehicleId = (vehicle.body.data as { id: string }).id;
    expect(
      (await owner('POST', '/api/service-orders', { vehicleId, complaint: 'Noise' })).status
    ).toBe(201);
    for (const email of ['owner@shop-1.test', 'desk@shop-1.test', 'mechanic@shop-1.test']) {
      const caller = await fixture.signInAs(email);
      const response = await caller('GET', '/api/dashboard?shopId=shop-2');
      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        counts: { openOrders: 1 },
        attention: [
          {
            kind: 'order',
            reason: 'oldest_order',
            vehicle: { id: vehicleId },
            customer: { id: customerId },
          },
        ],
      });
    }
    expect((await other('GET', '/api/dashboard?shopId=shop-1')).body.data).toMatchObject({
      counts: { openOrders: 0 },
      attention: [],
    });
  });
});
