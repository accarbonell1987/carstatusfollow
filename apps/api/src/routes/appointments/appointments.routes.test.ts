import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface AppointmentBody {
  id: string;
  status: string;
  scheduledAt: string | null;
  shopMessage: string | null;
}

describe('appointment routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let token: string;
  let customerId: string;
  let vehicleId: string;

  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

  /** Calls the portal as the signed-in customer. */
  const portal = async (method: string, path: string, body?: unknown, as = token) => {
    const response = await testApp.app.request(`/api/portal/appointments${path}`, {
      method,
      headers: {
        'X-Portal-Token': as,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return {
      status: response.status,
      body: (await response.json()) as { data?: unknown; error?: { code: string } },
    };
  };

  const signInCustomer = async (id: string) => {
    const link = await owner('POST', `/api/customers/${id}/portal-link`);
    const linkToken = (link.body.data as { url: string }).url
      .split('/portal/link/')[1]
      ?.split('?')[0];
    const session = await testApp.app.request('/api/portal/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: linkToken }),
    });
    return ((await session.json()) as { data: { accessToken: string } }).data.accessToken;
  };

  const requestVisit = (overrides: Record<string, unknown> = {}) =>
    portal('POST', '', {
      vehicleId,
      preferredDate: '2026-10-20',
      preferredSlot: 'morning',
      reason: 'Hace ruido la suspensión',
      ...overrides,
    });

  const listView = async (view: string, caller = owner) => {
    const result = await caller('GET', `/api/appointments?view=${view}`);
    return (result.body.data as { data: AppointmentBody[] }).data;
  };

  beforeEach(async () => {
    // 09:00 in Buenos Aires, the shop's timezone.
    testApp = await createTestApp({ now: () => new Date('2026-10-15T12:00:00Z') });
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', {
      name: 'Ana Pérez',
      email: 'ana@example.com',
      notifyOptIn: false,
    });
    customerId = idOf(customer.body);
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Cronos',
      plate: 'AB123CD',
    });
    vehicleId = idOf(vehicle.body);
    token = await signInCustomer(customerId);
    testApp.mailer.sent.length = 0;
  });

  it('takes a request from the portal and emails the customer the confirmed time', async () => {
    const requested = await requestVisit();
    expect(requested.status).toBe(201);
    expect(requested.body.data).toMatchObject({ status: 'requested', preferredSlot: 'morning' });
    expect(requested.body.data).not.toHaveProperty('customer');

    const pending = await listView('pending');
    expect(pending).toMatchObject([
      { status: 'requested', customer: { name: 'Ana Pérez', email: 'ana@example.com' } },
    ]);

    const confirmed = await owner('POST', `/api/appointments/${idOf(requested.body)}/confirm`, {
      scheduledAt: '2026-10-20T09:30:00-03:00',
      message: 'Traelo en ayunas de aceite',
    });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data).toMatchObject({
      status: 'confirmed',
      scheduledAt: '2026-10-20T12:30:00.000Z',
    });

    // Answers go out even when the customer opted out of status notices: they asked.
    expect(testApp.mailer.sent).toHaveLength(1);
    expect(testApp.mailer.sent[0]?.to).toBe('ana@example.com');
    expect(testApp.mailer.sent[0]?.subject).toContain(
      'Turno confirmado para el martes, 20 de octubre'
    );
    expect(testApp.mailer.sent[0]?.text).toContain(
      'a las 09:30 con tu Fiat Cronos patente AB123CD'
    );
    expect(testApp.mailer.sent[0]?.text).toContain('Traelo en ayunas de aceite');

    expect(await listView('pending')).toHaveLength(0);
    expect(await listView('upcoming')).toHaveLength(1);
    const mine = await portal('GET', '');
    expect(mine.body.data).toMatchObject({
      appointments: [{ status: 'confirmed', shopMessage: 'Traelo en ayunas de aceite' }],
      earliestDate: '2026-10-16',
      latestDate: '2026-12-14',
    });
  });

  it('only takes days from tomorrow up to the booking horizon', async () => {
    const today = await requestVisit({ preferredDate: '2026-10-15' });
    const tooFar = await requestVisit({ preferredDate: '2026-12-15' });
    const lastDay = await requestVisit({ preferredDate: '2026-12-14' });

    expect(today.status).toBe(400);
    expect(today.body.error?.code).toBe('APPOINTMENT_DATE_OUT_OF_RANGE');
    expect(tooFar.body.error?.code).toBe('APPOINTMENT_DATE_OUT_OF_RANGE');
    expect(lastDay.status).toBe(201);
  });

  it('caps the open requests a customer can have', async () => {
    for (const day of ['2026-10-16', '2026-10-17', '2026-10-18']) {
      expect((await requestVisit({ preferredDate: day })).status).toBe(201);
    }

    const fourth = await requestVisit({ preferredDate: '2026-10-19' });

    expect(fourth.status).toBe(409);
    expect(fourth.body.error?.code).toBe('APPOINTMENT_LIMIT_REACHED');
  });

  it('keeps customers to their own vehicles and appointments', async () => {
    const other = await owner('POST', '/api/customers', { name: 'Beto' });
    const otherToken = await signInCustomer(idOf(other.body));
    const requested = await requestVisit();

    const forSomeoneElse = await portal(
      'POST',
      '',
      { vehicleId, preferredDate: '2026-10-20', preferredSlot: 'afternoon' },
      otherToken
    );
    const cancelOthers = await portal(
      'POST',
      `/${idOf(requested.body)}/cancel`,
      undefined,
      otherToken
    );

    expect(forSomeoneElse.status).toBe(404);
    expect(cancelOthers.status).toBe(404);
  });

  it('tells the customer when the shop declines, and closes the request', async () => {
    const requested = await requestVisit({ preferredSlot: 'afternoon' });
    const id = idOf(requested.body);

    const declined = await owner('POST', `/api/appointments/${id}/decline`, {
      message: 'Esa semana estamos cerrados',
    });
    const confirmLater = await owner('POST', `/api/appointments/${id}/confirm`, {
      scheduledAt: '2026-10-21T10:00:00-03:00',
    });

    expect(declined.body.data).toMatchObject({ status: 'declined' });
    expect(testApp.mailer.sent[0]?.text).toContain(
      'No vamos a poder recibir tu Fiat Cronos patente AB123CD el martes, 20 de octubre a la tarde.'
    );
    expect(testApp.mailer.sent[0]?.text).toContain('Esa semana estamos cerrados');
    expect(confirmLater.status).toBe(409);
    expect(confirmLater.body.error?.code).toBe('APPOINTMENT_CLOSED');
    expect(await listView('past')).toMatchObject([{ id, status: 'declined' }]);
  });

  it('lets the customer cancel a visit that is still ahead', async () => {
    const requested = await requestVisit();
    const id = idOf(requested.body);
    await owner('POST', `/api/appointments/${id}/confirm`, {
      scheduledAt: '2026-10-20T09:00:00-03:00',
    });

    const cancelled = await portal('POST', `/${id}/cancel`);
    const again = await portal('POST', `/${id}/cancel`);

    expect(cancelled.body.data).toMatchObject({ status: 'cancelled' });
    expect(again.body.error?.code).toBe('APPOINTMENT_CLOSED');
    expect(await listView('upcoming')).toHaveLength(0);
  });

  it('only confirms times still ahead, and only for the front desk', async () => {
    const id = idOf((await requestVisit()).body);
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');

    const inThePast = await owner('POST', `/api/appointments/${id}/confirm`, {
      scheduledAt: '2026-10-15T08:00:00-03:00',
    });
    const byMechanic = await mechanic('POST', `/api/appointments/${id}/confirm`, {
      scheduledAt: '2026-10-20T09:00:00-03:00',
    });

    expect(inThePast.body.error?.code).toBe('APPOINTMENT_TIME_PASSED');
    expect(byMechanic.status).toBe(403);
    expect(await listView('pending', mechanic)).toHaveLength(1);
  });

  it('keeps the answer when the email cannot go out', async () => {
    const id = idOf((await requestVisit()).body);
    testApp.mailer.failure = new Error('SMTP down');

    const confirmed = await owner('POST', `/api/appointments/${id}/confirm`, {
      scheduledAt: '2026-10-20T09:00:00-03:00',
    });

    expect(confirmed.status).toBe(200);
    expect(await listView('upcoming')).toHaveLength(1);
  });

  it('keeps each shop to its own appointments', async () => {
    const id = idOf((await requestVisit()).body);
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    const confirm = await otherShop('POST', `/api/appointments/${id}/confirm`, {
      scheduledAt: '2026-10-20T09:00:00-03:00',
    });

    expect(confirm.status).toBe(404);
    expect(await listView('pending', otherShop)).toHaveLength(0);
  });
});
