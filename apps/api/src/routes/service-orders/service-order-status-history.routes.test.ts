import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface HistoryEntry {
  from: string | null;
  to: string;
  changedBy: { id: string; name: string } | null;
  at: string;
}

describe('service order status history', () => {
  let owner: ApiCaller;
  let otherShop: ApiCaller;
  let vehicleId: string;

  const openOrder = async (): Promise<string> => {
    const { body } = await owner('POST', '/api/service-orders', { vehicleId });
    return (body.data as { id: string }).id;
  };
  const history = async (caller: ApiCaller, orderId: string) =>
    caller('GET', `/api/service-orders/${orderId}/status-history`);

  beforeEach(async () => {
    const testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    otherShop = await testApp.signInAs('owner@shop-2.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: (customer.body.data as { id: string }).id,
      make: 'Fiat',
      model: 'Cronos',
      plate: 'AB123CD',
      currentOdometer: 40000,
    });
    vehicleId = (vehicle.body.data as { id: string }).id;
  });

  it('records the opening as the first entry, with no previous status and who opened it', async () => {
    const orderId = await openOrder();

    const { status, body } = await history(owner, orderId);
    const entries = body.data as HistoryEntry[];

    expect(status).toBe(200);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ from: null, to: 'received' });
    expect(typeof entries[0]?.changedBy?.id).toBe('string');
    expect(typeof entries[0]?.changedBy?.name).toBe('string');
    expect(new Date(entries[0]?.at ?? '').getTime()).not.toBeNaN();
  });

  it('records each status change in order with who made it', async () => {
    const orderId = await openOrder();

    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'in_progress' });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'finished' });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'in_progress' });

    const entries = (await history(owner, orderId)).body.data as HistoryEntry[];

    expect(entries.map(({ from, to }) => [from, to])).toEqual([
      [null, 'received'],
      ['received', 'in_progress'],
      ['in_progress', 'finished'],
      ['finished', 'in_progress'],
    ]);
    expect(entries.every((entry) => entry.changedBy !== null)).toBe(true);
    const times = entries.map((entry) => new Date(entry.at).getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it('does not record a change the order refuses', async () => {
    const orderId = await openOrder();

    const refused = await owner('POST', `/api/service-orders/${orderId}/status`, {
      status: 'delivered',
    });
    const entries = (await history(owner, orderId)).body.data as HistoryEntry[];

    expect(refused.status).toBe(409);
    expect(entries).toHaveLength(1);
  });

  it('keeps shops apart and answers 404 for an unknown order', async () => {
    const orderId = await openOrder();

    expect((await history(otherShop, orderId)).status).toBe(404);
    expect((await history(owner, 'missing')).status).toBe(404);
  });
});
