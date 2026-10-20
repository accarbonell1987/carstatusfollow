import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestApp, photoFile, type ApiCaller } from '../../test-support/create-test-app.js';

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
    expect(finished?.text).toMatch(/15\.000,00 \$/);
    expect(finished?.text).toContain('https://portal.test/portal/link/');
  });

  it('shows the drawing of each status, served by the web', async () => {
    const moveTo = await openOrder({ email: 'ana@example.com' });

    await moveTo('in_progress');
    await moveTo('waiting_parts');
    await moveTo('in_progress');
    await moveTo('finished');

    const scenes = testApp.mailer.sent.map(
      (mail) => /<img src="([^"]+\.gif)"/.exec(mail.html)?.[1]
    );
    expect(scenes).toEqual([
      'https://portal.test/mail/in-repair.gif',
      'https://portal.test/mail/waiting-parts.gif',
      'https://portal.test/mail/in-repair.gif',
      'https://portal.test/mail/ready.gif',
    ]);
  });

  it("heads the email with the shop's logo and signs it with its contact details", async () => {
    await owner('PUT', '/api/shop', {
      name: 'CBEN Service',
      slogan: null,
      address: 'Félix Bogado 545',
      phone: '0974 110-217',
      email: 'hola@cben.com.py',
      website: 'cben.com.py',
      location: null,
    });
    const moveTo = await openOrder({ email: 'ana@example.com' });

    await moveTo('in_progress');
    const form = new FormData();
    form.append('file', photoFile('image/png'));
    const logo = await testApp.uploadAs('owner@shop-1.test', '/api/shop/logo', form);
    await moveTo('finished');

    const [withoutLogo, withLogo] = testApp.mailer.sent;
    const { logoUrl } = logo.body.data as { logoUrl: string };
    expect(withoutLogo?.html).not.toContain('alt="Taller shop-1"');
    expect(withoutLogo?.html).toContain('Taller shop-1');
    expect(withLogo?.html).toContain(`<img src="${logoUrl}" alt="Taller shop-1"`);
    expect(withLogo?.text).toContain(
      'Taller shop-1\nFélix Bogado 545\n0974 110-217\nhola@cben.com.py\nhttps://cben.com.py'
    );
  });

  // Every shop sends through the platform's mailbox, but in its own name, and replies go to it.
  it('sends in the shop name and sends replies to the shop email', async () => {
    await owner('PUT', '/api/shop', {
      slogan: null,
      address: null,
      phone: null,
      email: 'hola@cben.com.py',
      website: null,
      location: null,
    });
    const moveTo = await openOrder({ email: 'ana@example.com' });

    await moveTo('in_progress');

    expect(testApp.mailer.sent.at(-1)).toMatchObject({
      senderName: 'Taller shop-1',
      replyTo: 'hola@cben.com.py',
    });
  });

  it('leaves replies to the platform when the shop has no contact email', async () => {
    const moveTo = await openOrder({ email: 'ana@example.com' });

    await moveTo('in_progress');

    const sent = testApp.mailer.sent.at(-1);
    expect(sent?.senderName).toBe('Taller shop-1');
    expect(sent?.replyTo).toBeUndefined();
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
