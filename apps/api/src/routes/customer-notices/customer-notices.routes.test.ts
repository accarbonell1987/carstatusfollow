import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

describe('customer notice routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let desk: ApiCaller;

  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;
  const subjects = () => testApp.mailer.sent.map((mail) => mail.subject);

  /** A vehicle of a new customer; returns a function that opens orders for it. */
  const vehicleOf = async (customer: Record<string, unknown>, plate = 'AB123CD') => {
    const created = await owner('POST', '/api/customers', { name: 'Ana Pérez', ...customer });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: idOf(created.body),
      make: 'Fiat',
      model: 'Cronos',
      plate,
    });
    return async (body: Record<string, unknown> = {}) => {
      const order = await owner('POST', '/api/service-orders', {
        vehicleId: idOf(vehicle.body),
        ...body,
      });
      const id = idOf(order.body);
      return {
        id,
        notifyCustomer: (order.body.data as { notifyCustomer: boolean }).notifyCustomer,
        moveTo: (status: string) => owner('POST', `/api/service-orders/${id}/status`, { status }),
      };
    };
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    desk = await testApp.signInAs('desk@shop-1.test');
  });

  it('starts with notices on, for the statuses the shop always emailed', async () => {
    const { body } = await desk('GET', '/api/customer-notices/settings');

    expect(body.data).toEqual({
      isOnByDefault: true,
      statuses: ['in_progress', 'waiting_parts', 'finished'],
    });
  });

  it('lets only the owner change the settings, and keeps statuses once, in flow order', async () => {
    const byDesk = await desk('PUT', '/api/customer-notices/settings', {
      isOnByDefault: false,
      statuses: [],
    });
    const byOwner = await owner('PUT', '/api/customer-notices/settings', {
      isOnByDefault: false,
      statuses: ['finished', 'received', 'finished'],
    });
    const invalid = await owner('PUT', '/api/customer-notices/settings', {
      isOnByDefault: true,
      statuses: ['delivered'],
    });

    expect(byDesk.status).toBe(403);
    expect(byOwner.body.data).toEqual({ isOnByDefault: false, statuses: ['received', 'finished'] });
    expect(invalid.status).toBe(400);
  });

  it('emails only the statuses the shop chose, receiving the car included', async () => {
    await owner('PUT', '/api/customer-notices/settings', {
      isOnByDefault: true,
      statuses: ['received', 'finished'],
    });
    const openOrder = await vehicleOf({ email: 'ana@example.com' });

    const order = await openOrder();
    await order.moveTo('in_progress');
    await order.moveTo('finished');

    expect(subjects()).toEqual([
      'Recibimos tu Fiat Cronos · Taller shop-1',
      'Tu Fiat Cronos está listo para retirar · Taller shop-1',
    ]);
    const notices = await owner('GET', `/api/service-orders/${order.id}/notices`);
    expect(notices.body.data).toMatchObject([
      { status: 'finished', trigger: 'auto', recipient: 'ana@example.com', sentBy: null },
      { status: 'received', trigger: 'auto' },
    ]);
  });

  it("starts each order from the shop's setting and lets the order change it", async () => {
    await owner('PUT', '/api/customer-notices/settings', {
      isOnByDefault: false,
      statuses: ['in_progress', 'finished'],
    });
    const openOrder = await vehicleOf({ email: 'ana@example.com' });

    const quiet = await openOrder();
    await quiet.moveTo('in_progress');
    const asked = await openOrder({ notifyCustomer: true });
    await asked.moveTo('in_progress');
    const switched = await openOrder();
    await owner('PUT', `/api/service-orders/${switched.id}`, { notifyCustomer: true });
    await switched.moveTo('in_progress');

    expect(quiet.notifyCustomer).toBe(false);
    expect(asked.notifyCustomer).toBe(true);
    expect(subjects()).toHaveLength(2);
  });

  it('sends the current status on request, whatever the switches say, and records who sent it', async () => {
    await owner('PUT', '/api/customer-notices/settings', { isOnByDefault: false, statuses: [] });
    const openOrder = await vehicleOf({ email: 'ana@example.com' });
    const order = await openOrder();
    await order.moveTo('waiting_parts');

    const sent = await desk('POST', `/api/service-orders/${order.id}/notices`);

    expect(sent.status).toBe(201);
    expect(sent.body.data).toMatchObject({
      status: 'waiting_parts',
      trigger: 'manual',
      sentBy: { id: 'user-2' },
    });
    expect(subjects()).toEqual(['Tu Fiat Cronos está esperando repuestos · Taller shop-1']);
  });

  it('explains why a notice cannot go out', async () => {
    const withoutEmail = await (await vehicleOf({}))();
    const declined = await (
      await vehicleOf({ email: 'b@example.com', notifyOptIn: false }, 'BB222BB')
    )();
    const delivered = await (await vehicleOf({ email: 'c@example.com' }, 'CC333CC'))();
    await delivered.moveTo('in_progress');
    await delivered.moveTo('finished');
    await delivered.moveTo('delivered');
    const send = async (orderId: string) =>
      (await desk('POST', `/api/service-orders/${orderId}/notices`)).body.error?.code;

    expect(await send(withoutEmail.id)).toBe('CUSTOMER_EMAIL_MISSING');
    expect(await send(declined.id)).toBe('CUSTOMER_NOTICES_DECLINED');
    expect(await send(delivered.id)).toBe('NOTICE_NOT_AVAILABLE');
  });

  it('keeps shops apart', async () => {
    const order = await (await vehicleOf({ email: 'ana@example.com' }))();
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    expect((await otherShop('POST', `/api/service-orders/${order.id}/notices`)).status).toBe(404);
    expect((await otherShop('GET', `/api/service-orders/${order.id}/notices`)).status).toBe(404);
  });
});
