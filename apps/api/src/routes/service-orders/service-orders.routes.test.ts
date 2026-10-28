import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface OrderBody {
  id: string;
  number: number;
  status: string;
  subtotal: number;
  tax: number;
  total: number;
  finishedAt: string | null;
  customer: { id: string; name: string };
  items: {
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
}

describe('service order routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let vehicleId: string;

  const openOrder = async (caller: ApiCaller = owner, body: object = {}) => {
    const { status, body: response } = await caller('POST', '/api/service-orders', {
      vehicleId,
      ...body,
    });
    return { status, order: response.data as OrderBody, code: response.error?.code };
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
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

  it('opens numbered orders for the vehicle owner and moves the odometer forward', async () => {
    const first = await openOrder(owner, { odometerIn: 45200, complaint: 'Ruido al frenar' });
    const second = await openOrder();
    const vehicle = await owner('GET', `/api/vehicles/${vehicleId}`);

    expect(first.status).toBe(201);
    expect(first.order).toMatchObject({ number: 1, status: 'received', customer: { name: 'Ana' } });
    expect(second.order.number).toBe(2);
    expect((vehicle.body.data as { currentOdometer: number }).currentOdometer).toBe(45200);
  });

  it('numbers each shop on its own and keeps shops apart', async () => {
    const { order } = await openOrder();
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    expect((await otherShop('GET', `/api/service-orders/${order.id}`)).status).toBe(404);
    expect((await otherShop('POST', '/api/service-orders', { vehicleId })).status).toBe(404);
  });

  it('copies name and price from the catalog and keeps totals in step', async () => {
    const serviceType = await owner('POST', '/api/service-types', {
      name: 'Cambio de aceite',
      defaultLaborPrice: 15000,
    });
    const part = await owner('POST', '/api/parts', { name: 'Filtro', unitPrice: 8500.5 });
    const { order } = await openOrder();

    await owner('POST', `/api/service-orders/${order.id}/items`, {
      kind: 'labor',
      serviceTypeId: (serviceType.body.data as { id: string }).id,
    });
    const withPart = await owner('POST', `/api/service-orders/${order.id}/items`, {
      kind: 'part',
      partId: (part.body.data as { id: string }).id,
      quantity: 2,
    });
    const withTax = await owner('PUT', `/api/service-orders/${order.id}`, { tax: 1000 });

    expect((withPart.body.data as OrderBody).items).toMatchObject([
      { description: 'Cambio de aceite', unitPrice: 15000, lineTotal: 15000 },
      { description: 'Filtro', quantity: 2, unitPrice: 8500.5, lineTotal: 17001 },
    ]);
    expect(withTax.body.data).toMatchObject({ subtotal: 32001, tax: 1000, total: 33001 });
  });

  it('keeps the order price when the catalog price changes later', async () => {
    const part = await owner('POST', '/api/parts', { name: 'Filtro', unitPrice: 8500 });
    const partId = (part.body.data as { id: string }).id;
    const { order } = await openOrder();
    await owner('POST', `/api/service-orders/${order.id}/items`, { kind: 'part', partId });

    await owner('PUT', `/api/parts/${partId}`, { unitPrice: 9900 });
    const reloaded = await owner('GET', `/api/service-orders/${order.id}`);

    expect((reloaded.body.data as OrderBody).items[0]?.unitPrice).toBe(8500);
  });

  it('updates and removes items, recalculating the total', async () => {
    const { order } = await openOrder();
    const added = await owner('POST', `/api/service-orders/${order.id}/items`, {
      kind: 'labor',
      description: 'Diagnóstico',
      unitPrice: 5000,
    });
    const itemId = (added.body.data as OrderBody).items[0]?.id ?? '';

    const updated = await owner('PUT', `/api/service-orders/${order.id}/items/${itemId}`, {
      quantity: 1.5,
    });
    const removed = await owner('DELETE', `/api/service-orders/${order.id}/items/${itemId}`);

    expect((updated.body.data as OrderBody).total).toBe(7500);
    expect(removed.body.data).toMatchObject({ items: [], total: 0 });
  });

  it('rejects an item with neither description nor catalog reference', async () => {
    const { order } = await openOrder();

    const { status, body } = await owner('POST', `/api/service-orders/${order.id}/items`, {
      kind: 'labor',
    });

    expect(status).toBe(400);
    expect(body.error?.code).toBe('VALIDATION_ERROR');
  });

  it('follows the status flow and locks items once finished', async () => {
    const { order } = await openOrder();
    const path = `/api/service-orders/${order.id}`;

    const skip = await owner('POST', `${path}/status`, { status: 'delivered' });
    await owner('POST', `${path}/status`, { status: 'in_progress' });
    const finished = await owner('POST', `${path}/status`, { status: 'finished' });
    const locked = await owner('POST', `${path}/items`, { kind: 'labor', description: 'Extra' });
    const reopened = await owner('POST', `${path}/status`, { status: 'in_progress' });

    expect(skip.body.error?.code).toBe('INVALID_STATUS_CHANGE');
    expect((finished.body.data as OrderBody).finishedAt).not.toBeNull();
    expect(locked.status).toBe(409);
    expect(locked.body.error?.code).toBe('ORDER_LOCKED');
    expect(reopened.body.data).toMatchObject({ status: 'in_progress', finishedAt: null });
  });

  it('lists newest first and finds orders by number, plate or status', async () => {
    await openOrder(owner, { complaint: 'Service de 50.000' });
    const { order: second } = await openOrder();
    await owner('POST', `/api/service-orders/${second.id}/status`, { status: 'in_progress' });

    const all = await owner('GET', '/api/service-orders');
    const byNumber = await owner('GET', '/api/service-orders/filter?search=%231');
    const byPlate = await owner('GET', '/api/service-orders/filter?search=ab-123');
    const working = await owner('GET', '/api/service-orders/filter?status=in_progress');

    const numbers = (response: typeof all) =>
      (response.body.data as { data: OrderBody[] }).data.map((order) => order.number);
    expect(numbers(all)).toEqual([2, 1]);
    expect(numbers(byNumber)).toEqual([1]);
    expect(numbers(byPlate)).toEqual([2, 1]);
    expect(numbers(working)).toEqual([2]);
  });

  it('lets the advisor work the order but not delete it', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');
    const { order } = await openOrder(desk);
    const path = `/api/service-orders/${order.id}`;

    expect((await desk('PUT', path, { diagnosis: 'Pastillas gastadas' })).status).toBe(200);
    expect((await desk('POST', `${path}/status`, { status: 'in_progress' })).status).toBe(200);
    expect((await desk('DELETE', path)).status).toBe(403);
  });

  it('deletes only untouched or cancelled orders', async () => {
    const { order: untouched } = await openOrder();
    const { order: started } = await openOrder();
    await owner('POST', `/api/service-orders/${started.id}/status`, { status: 'in_progress' });

    const blocked = await owner('DELETE', `/api/service-orders/${started.id}`);
    const deleted = await owner('DELETE', `/api/service-orders/${untouched.id}`);

    expect(blocked.body.error?.code).toBe('ORDER_NOT_DELETABLE');
    expect(deleted.status).toBe(200);
  });

  it('keeps history: a vehicle or customer with orders cannot be deleted', async () => {
    const { order } = await openOrder();

    const vehicle = await owner('DELETE', `/api/vehicles/${vehicleId}`);
    const customer = await owner('DELETE', `/api/customers/${order.customer.id}`);

    expect(vehicle.body.error?.code).toBe('VEHICLE_HAS_ORDERS');
    expect(customer.status).toBe(409);
  });
});

describe('service order routes under a monthly order cap', () => {
  it('counts the month in /api/plan/usage and refuses the order past the cap', async () => {
    const testApp = await createTestApp({ planLimits: { orders: 2 } });
    const owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: (customer.body.data as { id: string }).id,
      make: 'Fiat',
      model: 'Cronos',
    });
    const open = () =>
      owner('POST', '/api/service-orders', { vehicleId: (vehicle.body.data as { id: string }).id });

    expect((await open()).status).toBe(201);
    expect((await open()).status).toBe(201);
    const refused = await open();
    const usage = await owner('GET', '/api/plan/usage');

    expect(refused.status).toBe(403);
    expect(refused.body.error?.code).toBe('PLAN_ORDER_LIMIT');
    expect(usage.body.data).toMatchObject({ orders: { used: 2, limit: 2 } });
  });
});
