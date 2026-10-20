import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

describe('customer portal routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let clock: Date;
  let customerId: string;
  let vehicleId: string;
  let orderId: string;

  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

  /** Calls the portal as a customer holding `token`, or anonymously. */
  const portal = async (method: string, path: string, token?: string, body?: unknown) => {
    const response = await testApp.app.request(`/api/portal${path}`, {
      method,
      headers: {
        ...(token ? { 'X-Portal-Token': token } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return {
      status: response.status,
      body: (await response.json()) as { data?: unknown; error?: { code: string } },
    };
  };

  const linkTokenOf = (url: string) => url.split('/portal/link/')[1]?.split('?')[0] ?? '';

  /** What the customer gets after opening a link the shop sent. */
  const signInCustomer = async (id = customerId) => {
    const link = await owner('POST', `/api/customers/${id}/portal-link`);
    const { url } = link.body.data as { url: string };
    const session = await portal('POST', '/sessions', undefined, { token: linkTokenOf(url) });
    return (session.body.data as { accessToken: string }).accessToken;
  };

  beforeEach(async () => {
    clock = new Date('2026-10-15T12:00:00Z');
    testApp = await createTestApp({ now: () => clock });
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', {
      name: 'Ana Pérez',
      email: 'ana@example.com',
    });
    customerId = idOf(customer.body);
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Cronos',
      plate: 'AB123CD',
    });
    vehicleId = idOf(vehicle.body);
    const order = await owner('POST', '/api/service-orders', {
      vehicleId,
      complaint: 'Ruido al frenar',
      notes: 'Cliente apurado, ofrecer pastillas de segunda',
    });
    orderId = idOf(order.body);
    await owner('POST', `/api/service-orders/${orderId}/items`, {
      kind: 'labor',
      description: 'Cambio de pastillas',
      quantity: 1,
      unitPrice: 30000,
    });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'in_progress' });
  });

  it('counts how the customer got in and the days they come back, for usage metrics', async () => {
    const link = await owner('POST', `/api/customers/${customerId}/portal-link`);
    const { url } = link.body.data as { url: string };
    expect(url).toMatch(/\?src=shop_link$/);

    const session = await portal('POST', '/sessions', undefined, {
      token: linkTokenOf(url),
      source: 'shop_link',
    });
    const token = (session.body.data as { accessToken: string }).accessToken;
    await portal('GET', '/me', token);
    await portal('GET', '/me', token);
    await portal('POST', '/sessions', undefined, { token: linkTokenOf(url), source: 'made-up' });
    await new Promise((resolve) => setTimeout(resolve, 0));

    const { usageRepository } = testApp;
    expect(usageRepository.events.map(({ name, source }) => `${name} ${String(source)}`)).toEqual([
      'portal_session_opened shop_link',
      'portal_session_opened undefined',
    ]);
    expect(usageRepository.marks.map(({ actorKind, day }) => `${actorKind} ${day}`)).toEqual([
      'staff 2026-10-15',
      'customer 2026-10-15',
    ]);
  });

  it('opens a session from a shared link and shows the customer their vehicles', async () => {
    const token = await signInCustomer();

    const overview = await portal('GET', '/me', token);

    expect(overview.status).toBe(200);
    expect(overview.body.data).toMatchObject({
      shop: { name: 'Taller shop-1', logoUrl: null },
      customer: { name: 'Ana Pérez' },
      vehicles: [
        { id: vehicleId, plate: 'AB123CD', currentOrder: { number: 1, status: 'in_progress' } },
      ],
    });
  });

  it('shows a repair split into stages, with costs only when the shop allows it', async () => {
    const created = await owner('POST', '/api/repair-jobs', {
      vehicleId,
      title: 'Motor: cigüeñal fundido',
      summary: 'Hay que rectificar el cigüeñal.',
      stages: [
        { title: 'Diagnóstico', estimatedAmount: 50000 },
        { title: 'Rectificado', isExternal: true, customerNote: 'Va a la rectificadora.' },
      ],
    });
    const repairId = idOf(created.body);
    const stageId = (created.body.data as { stages: { id: string }[] }).stages[0]?.id ?? '';
    await owner('POST', `/api/repair-jobs/${repairId}/stages/${stageId}/order`, {
      serviceOrderId: orderId,
    });
    await owner('PUT', `/api/repair-jobs/${repairId}`, { holdReason: 'Esperando aprobación' });
    const token = await signInCustomer();

    const overview = await portal('GET', '/me', token);
    const detail = await portal('GET', `/vehicles/${vehicleId}`, token);

    expect(overview.body.data).toMatchObject({
      vehicles: [
        {
          // The stage's order is followed through the repair, not as a visit of its own.
          currentOrder: null,
          currentRepair: {
            title: 'Motor: cigüeñal fundido',
            status: 'on_hold',
            currentStageTitle: 'Diagnóstico',
          },
        },
      ],
    });
    const [vehicle] = (overview.body.data as { vehicles: { coverPhotoUrl: string | null }[] })
      .vehicles;
    expect(vehicle?.coverPhotoUrl).toContain(`/vehicles/${vehicleId}/`);
    expect(detail.body.data).toMatchObject({
      repairs: [
        {
          number: 1,
          status: 'on_hold',
          holdReason: 'Esperando aprobación',
          progress: { done: 0, total: 2 },
          costs: { estimated: 50000, spent: 30000 },
          stages: [
            { title: 'Diagnóstico', state: 'in_progress', order: { id: orderId }, spent: 30000 },
            {
              title: 'Rectificado',
              isExternal: true,
              customerNote: 'Va a la rectificadora.',
              order: null,
            },
          ],
        },
      ],
    });

    await owner('PUT', `/api/repair-jobs/${repairId}`, { areCostsVisible: false });
    const hidden = await portal('GET', `/vehicles/${vehicleId}`, token);
    expect(hidden.body.data).toMatchObject({
      repairs: [{ costs: null, stages: [{ spent: null, estimatedAmount: null }, {}] }],
    });

    await owner('PUT', `/api/repair-jobs/${repairId}`, { isCancelled: true });
    const cancelled = await portal('GET', `/vehicles/${vehicleId}`, token);
    expect(cancelled.body.data).toMatchObject({ repairs: [] });
  });

  it('shows the customer how to reach the shop', async () => {
    const location = { latitude: -25.30401914925887, longitude: -57.631874731940364 };
    await owner('PUT', '/api/shop', {
      name: 'CBEN Service',
      slogan: 'Todo en un solo lugar',
      address: 'Félix Bogado 545 casi Haití',
      phone: '0974 110-217',
      email: 'hola@cben.com.py',
      website: 'cben.com.py',
      location,
    });
    const token = await signInCustomer();

    const overview = await portal('GET', '/me', token);

    expect(overview.body.data).toMatchObject({
      shop: {
        name: 'Taller shop-1',
        slogan: 'Todo en un solo lugar',
        address: 'Félix Bogado 545 casi Haití',
        phone: '0974 110-217',
        email: 'hola@cben.com.py',
        website: 'https://cben.com.py',
        location,
        logoUrl: null,
      },
    });
  });

  it('shows a vehicle with its orders, never the internal notes', async () => {
    const token = await signInCustomer();

    const detail = await portal('GET', `/vehicles/${vehicleId}`, token);
    const { orders } = detail.body.data as { orders: Record<string, unknown>[] };

    expect(detail.status).toBe(200);
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ complaint: 'Ruido al frenar', total: 30000 });
    expect(orders[0]).not.toHaveProperty('notes');
  });

  it('keeps each customer to their own vehicles and orders', async () => {
    const other = await owner('POST', '/api/customers', { name: 'Beto' });
    const otherToken = await signInCustomer(idOf(other.body));

    expect((await portal('GET', `/vehicles/${vehicleId}`, otherToken)).status).toBe(404);
    expect((await portal('GET', `/orders/${orderId}/photos`, otherToken)).status).toBe(404);
  });

  it('hides the previous owner orders after the vehicle changes hands', async () => {
    const buyer = await owner('POST', '/api/customers', { name: 'Beto' });
    const buyerId = idOf(buyer.body);
    await owner('PUT', `/api/vehicles/${vehicleId}`, { customerId: buyerId });
    const sellerToken = await signInCustomer();
    const buyerToken = await signInCustomer(buyerId);

    const sellerView = await portal('GET', '/me', sellerToken);
    const buyerView = await portal('GET', `/vehicles/${vehicleId}`, buyerToken);

    expect((sellerView.body.data as { vehicles: unknown[] }).vehicles).toEqual([]);
    expect(buyerView.body.data).toMatchObject({ orders: [], vehicle: { currentOrder: null } });
  });

  it('lists the photos of the customer orders', async () => {
    const token = await signInCustomer();
    const form = new FormData();
    form.append('file', new File([new Uint8Array([1, 2, 3])], 'freno.jpg', { type: 'image/jpeg' }));
    await testApp.uploadAs('owner@shop-1.test', `/api/service-orders/${orderId}/photos`, form);

    const photos = await portal('GET', `/orders/${orderId}/photos`, token);

    expect(photos.status).toBe(200);
    expect(photos.body.data).toHaveLength(1);
  });

  it('shows the customer the photos of their vehicle, and no one else', async () => {
    const token = await signInCustomer();
    const other = await owner('POST', '/api/customers', { name: 'Beto' });
    const otherToken = await signInCustomer(idOf(other.body));

    const photos = await portal('GET', `/vehicles/${vehicleId}/photos`, token);

    expect(photos.status).toBe(200);
    expect(photos.body.data).toHaveLength(1);
    expect((await portal('GET', `/vehicles/${vehicleId}/photos`, otherToken)).status).toBe(404);
    expect((await portal('GET', `/vehicles/${vehicleId}/photos`)).status).toBe(401);
  });

  it('turns away expired links, missing sessions and signed-out devices', async () => {
    const link = await owner('POST', `/api/customers/${customerId}/portal-link`);
    const { url } = link.body.data as { url: string };
    const token = await signInCustomer();

    clock = new Date('2026-10-23T12:00:00Z');
    const expired = await portal('POST', '/sessions', undefined, { token: linkTokenOf(url) });
    const anonymous = await portal('GET', '/me');
    await portal('DELETE', '/sessions/current', token);
    const signedOut = await portal('GET', '/me', token);

    expect(expired.body.error?.code).toBe('PORTAL_LINK_INVALID');
    expect(anonymous.body.error?.code).toBe('PORTAL_SESSION_REQUIRED');
    expect(signedOut.status).toBe(401);
  });

  it('emails a link from the QR sticker only to the address on file, once a minute', async () => {
    const sticker = await testApp.app.request(`/api/vehicles/${vehicleId}/portal-sticker.pdf`, {
      headers: { Authorization: `Bearer ${await testApp.accessTokenFor('mechanic@shop-1.test')}` },
    });
    const [code = ''] = testApp.portalRepository.vehicleCodes.keys();

    const summary = await portal('GET', `/vehicle-codes/${code.toLowerCase()}`);
    const wrong = await portal('POST', '/link-requests', undefined, {
      code,
      email: 'x@example.com',
    });
    await portal('POST', '/link-requests', undefined, { code, email: ' ANA@example.com ' });
    await portal('POST', '/link-requests', undefined, { code, email: 'ana@example.com' });

    expect(sticker.status).toBe(200);
    expect(sticker.headers.get('Content-Disposition')).toBe(
      'attachment; filename="etiqueta-AB123CD.pdf"'
    );
    expect(summary.body.data).toEqual({
      shop: { name: 'Taller shop-1', logoUrl: null },
      vehicle: { make: 'Fiat', model: 'Cronos' },
      emailOnFile: true,
    });
    expect(wrong.status).toBe(202);
    expect(testApp.mailer.sent.filter((mail) => mail.subject.startsWith('Tu acceso'))).toHaveLength(
      1
    );
    expect(testApp.mailer.sent.at(-1)).toMatchObject({ to: 'ana@example.com' });
    expect(testApp.mailer.sent.at(-1)?.text).toContain('https://portal.test/portal/link/');
  });

  it('answers 404 for a code that matches no vehicle', async () => {
    expect((await portal('GET', '/vehicle-codes/NOPE')).status).toBe(404);
  });

  it('lets the front desk share links and keeps shops apart', async () => {
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    expect((await mechanic('POST', `/api/customers/${customerId}/portal-link`)).status).toBe(403);
    expect((await otherShop('POST', `/api/customers/${customerId}/portal-link`)).status).toBe(404);
    expect((await otherShop('GET', `/api/vehicles/${vehicleId}/portal-sticker.pdf`)).status).toBe(
      404
    );
  });
});
