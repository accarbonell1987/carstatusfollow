import { describe, expect, it } from 'vitest';

import { createTestApp } from '../../test-support/create-test-app.js';

/** A vehicle with two finished visits and one in the shop now. */
async function vehicleWithVisits(options: Parameters<typeof createTestApp>[0] = {}) {
  const testApp = await createTestApp(options);
  const owner = await testApp.signInAs('owner@shop-1.test');
  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;
  const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
  const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
    customerId: idOf(customer.body),
    make: 'Fiat',
    model: 'Cronos',
    plate: 'AB123CD',
  });
  const vehicleId = idOf(vehicle.body);

  const visit = async (status: 'finished' | 'in_progress', oilLiters: number) => {
    const order = await owner('POST', '/api/service-orders', {
      vehicleId,
      intake: { fuelLevel: 'half' },
    });
    const orderId = idOf(order.body);
    await owner('POST', `/api/service-orders/${orderId}/items`, {
      kind: 'labor',
      description: 'Cambio de aceite',
      quantity: 1,
      unitPrice: 100,
    });
    await owner('POST', `/api/service-orders/${orderId}/items`, {
      kind: 'part',
      description: 'Aceite 5W30',
      quantity: oilLiters,
      unitPrice: 10,
    });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'in_progress' });
    if (status === 'finished') {
      await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'finished' });
    }
  };
  await visit('finished', 4);
  await visit('finished', 4);
  await visit('in_progress', 5);

  return { testApp, owner, vehicleId };
}

describe('vehicle timeline', () => {
  it('lists every visit with its reception record and adds up the finished ones', async () => {
    const { owner, vehicleId } = await vehicleWithVisits();

    const { status, body } = await owner('GET', `/api/vehicles/${vehicleId}/timeline`);
    const timeline = body.data as {
      orders: { status: string; intake: { fuelLevel: string } | null }[];
      totals: Record<string, unknown>;
      supplies: Record<string, unknown>[];
      repairs: unknown[] | null;
      upcoming: unknown[] | null;
    };

    expect(status).toBe(200);
    expect(timeline.orders.map((order) => order.status)).toEqual([
      'in_progress',
      'finished',
      'finished',
    ]);
    expect(timeline.orders[0]?.intake?.fuelLevel).toBe('half');
    expect(timeline.totals).toMatchObject({ visitCount: 2, labor: 200, parts: 80 });
    expect(timeline.supplies).toMatchObject([
      { description: 'Aceite 5W30', quantity: 8, orderCount: 2, spent: 80 },
    ]);
    expect(timeline.repairs).toEqual([]);
    expect(Array.isArray(timeline.upcoming)).toBe(true);
  });

  it('leaves out repairs and reminders the plan does not have', async () => {
    const { owner, vehicleId } = await vehicleWithVisits({ modules: ['workshop'] });

    const { body } = await owner('GET', `/api/vehicles/${vehicleId}/timeline`);

    expect(body.data).toMatchObject({ repairs: null, upcoming: null });
  });

  it('keeps shops apart', async () => {
    const { testApp, vehicleId } = await vehicleWithVisits();
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    expect((await otherShop('GET', `/api/vehicles/${vehicleId}/timeline`)).status).toBe(404);
  });
});
