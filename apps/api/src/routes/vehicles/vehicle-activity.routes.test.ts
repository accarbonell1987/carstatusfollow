import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface VehicleBody {
  plate: string;
  activity: {
    lastVisitAt: string | null;
    openOrder: { id: string; number: number; status: string } | null;
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

describe('vehicle activity and its filters', () => {
  let clock: Date;
  let owner: ApiCaller;
  const ids: Record<string, string> = {};

  const list = async (query = '') => {
    const { body } = await owner('GET', `/api/vehicles/filter?page=1&pageSize=20${query}`);
    return (body.data as { data: VehicleBody[] }).data;
  };
  const plates = async (query: string) =>
    (await list(query)).map((vehicle) => vehicle.plate).sort();

  const openOrder = async (plate: string, odometerIn?: number) => {
    const { body } = await owner('POST', '/api/service-orders', {
      vehicleId: ids[plate],
      odometerIn,
    });
    return (body.data as { id: string }).id;
  };
  const moveTo = (orderId: string, status: string) =>
    owner('POST', `/api/service-orders/${orderId}/status`, { status });

  beforeEach(async () => {
    clock = new Date();
    const testApp = await createTestApp({ now: () => clock });
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
    const customerId = (customer.body.data as { id: string }).id;
    for (const plate of ['HERE111', 'DONE222', 'GONE333', 'NEVER44']) {
      const registered = await testApp.registerVehicleAs('owner@shop-1.test', {
        customerId,
        make: 'Toyota',
        model: 'Hilux',
        plate,
      });
      ids[plate] = (registered.body.data as { id: string }).id;
    }
  });

  it('shows the last visit and the order a vehicle is at the shop for', async () => {
    const here = await openOrder('HERE111');
    await moveTo(here, 'in_progress');
    const done = await openOrder('DONE222');
    await moveTo(done, 'in_progress');
    await moveTo(done, 'finished');
    await moveTo(done, 'delivered');
    const cancelled = await openOrder('GONE333');
    await moveTo(cancelled, 'cancelled');

    const byPlate = Object.fromEntries((await list()).map((vehicle) => [vehicle.plate, vehicle]));

    expect(byPlate['HERE111']?.activity.openOrder).toMatchObject({
      id: here,
      status: 'in_progress',
    });
    expect(byPlate['HERE111']?.activity.lastVisitAt).not.toBeNull();
    expect(byPlate['DONE222']?.activity).toMatchObject({ openOrder: null });
    expect(byPlate['DONE222']?.activity.lastVisitAt).not.toBeNull();
    // A cancelled order is not a visit.
    expect(byPlate['GONE333']?.activity).toEqual({ lastVisitAt: null, openOrder: null });
    expect(await plates('&inShop=true')).toEqual(['HERE111']);
  });

  it('finds the vehicles with no visit since a date', async () => {
    await openOrder('HERE111');
    const cancelled = await openOrder('GONE333');
    await moveTo(cancelled, 'cancelled');

    const since = new Date(Date.now() - 60_000).toISOString();

    expect(await plates(`&idleSince=${since}`)).toEqual(['DONE222', 'GONE333', 'NEVER44']);
  });

  it('finds the vehicles whose next service is due', async () => {
    const oil = await owner('POST', '/api/service-types', { name: 'Cambio de aceite' });
    const serviceTypeId = (oil.body.data as { id: string }).id;
    await owner('POST', '/api/maintenance-rules', { serviceTypeId, everyMonths: 6 });
    const order = await openOrder('DONE222', 45000);
    await owner('POST', `/api/service-orders/${order}/items`, { kind: 'labor', serviceTypeId });
    await moveTo(order, 'in_progress');
    await moveTo(order, 'finished');

    expect(await plates('&serviceDue=true')).toEqual([]);

    clock = new Date(clock.getTime() + 200 * DAY_MS);

    expect(await plates('&serviceDue=true')).toEqual(['DONE222']);
    expect(await plates('&serviceDue=false')).toHaveLength(4);
  });
});
