import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

describe('order status emails', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;

  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

  /** Opens an order for a new customer and returns a function that moves its status. */
  const openOrder = async (customer: Record<string, unknown>, plate = 'AB123CD') => {
    const created = await owner('POST', '/api/customers', { name: 'Ana Pérez', ...customer });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: idOf(created.body),
      make: 'Fiat',
      model: 'Cronos',
      plate,
    });
    const order = await owner('POST', '/api/service-orders', { vehicleId: idOf(vehicle.body) });
    const orderId = idOf(order.body);
    await owner('POST', `/api/service-orders/${orderId}/items`, {
      kind: 'labor',
      description: 'Cambio de aceite',
      quantity: 1,
      unitPrice: 15000,
    });
    return (status: string) => owner('POST', `/api/service-orders/${orderId}/status`, { status });
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
  });

  it('emails the customer while the vehicle is in the shop, with a portal link', async () => {
    const moveTo = await openOrder({ email: 'ana@example.com' });

    await moveTo('in_progress');
    await moveTo('waiting_parts');
    await moveTo('in_progress');
    await moveTo('finished');
    await moveTo('delivered');

    const subjects = testApp.mailer.sent.map((mail) => mail.subject);
    expect(subjects).toEqual([
      'Estamos trabajando en tu Fiat Cronos · Taller shop-1',
      'Tu Fiat Cronos está esperando repuestos · Taller shop-1',
      'Estamos trabajando en tu Fiat Cronos · Taller shop-1',
      'Tu Fiat Cronos está listo para retirar · Taller shop-1',
    ]);
    const finished = testApp.mailer.sent.at(-1);
    expect(finished?.to).toBe('ana@example.com');
    expect(finished?.text).toContain('Fiat Cronos patente AB123CD está listo');
    expect(finished?.text).toMatch(/\$\s15\.000,00/);
    expect(finished?.text).toContain('https://portal.test/portal/link/');
  });

  it('stays quiet for customers without email or who opted out', async () => {
    const noEmail = await openOrder({});
    const optedOut = await openOrder({ email: 'beto@example.com', notifyOptIn: false }, 'AC456EF');

    await noEmail('in_progress');
    await optedOut('in_progress');

    expect(testApp.mailer.sent).toEqual([]);
  });

  it('still changes the status when the email cannot be sent', async () => {
    const moveTo = await openOrder({ email: 'ana@example.com' });
    testApp.mailer.failure = new Error('SMTP down');
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const response = await moveTo('in_progress');

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ status: 'in_progress' });
    expect(logged).toHaveBeenCalledOnce();
    logged.mockRestore();
  });
});
