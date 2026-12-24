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

  describe('calendar file', () => {
    const getCalendar = async (id: string, as = token) => {
      const response = await testApp.app.request(`/api/portal/appointments/${id}/calendar.ics`, {
        headers: { 'X-Portal-Token': as },
      });
      return { response, text: await response.text() };
    };
    const confirm = (id: string, scheduledAt: string) =>
      owner('POST', `/api/appointments/${id}/confirm`, { scheduledAt });

    it('keeps the event when the shop moves the visit, with the new time', async () => {
      const id = idOf((await requestVisit()).body);
      await confirm(id, '2026-10-20T09:30:00-03:00');
      const first = await getCalendar(id);
      await confirm(id, '2026-10-21T15:00:00-03:00');
      const second = await getCalendar(id);

      expect(first.response.status).toBe(200);
      expect(first.response.headers.get('Content-Type')).toBe('text/calendar; charset=utf-8');
      expect(first.text).toContain('DTSTART:20261020T123000Z');
      expect(second.text).toContain('DTSTART:20261021T180000Z');
      expect(first.text).toContain(`UID:${id}@carstatus`);
      expect(second.text).toContain(`UID:${id}@carstatus`);
      expect(second.text).toContain('Vehículo: Fiat Cronos (AB123CD)');
    });

    it('exists only for a confirmed visit', async () => {
      const id = idOf((await requestVisit()).body);
      const requested = await getCalendar(id);
      await confirm(id, '2026-10-20T09:30:00-03:00');
      await portal('POST', `/${id}/cancel`);
      const cancelled = await getCalendar(id);

      expect(requested.response.status).toBe(409);
      expect(requested.text).toContain('APPOINTMENT_NOT_UPCOMING');
      expect(cancelled.response.status).toBe(409);
    });

    it('is only for the customer of the visit', async () => {
      const id = idOf((await requestVisit()).body);
      await confirm(id, '2026-10-20T09:30:00-03:00');
      const other = await owner('POST', '/api/customers', { name: 'Beto' });

      const asOther = await getCalendar(id, await signInCustomer(idOf(other.body)));
      const signedOut = await getCalendar(id, 'nope');

      expect(asOther.response.status).toBe(404);
      expect(signedOut.response.status).toBe(401);
    });
  });

  it('only confirms times still ahead, and lets the advisor confirm', async () => {
    const id = idOf((await requestVisit()).body);
    const desk = await testApp.signInAs('desk@shop-1.test');

    const inThePast = await owner('POST', `/api/appointments/${id}/confirm`, {
      scheduledAt: '2026-10-15T08:00:00-03:00',
    });
    const byDesk = await desk('POST', `/api/appointments/${id}/confirm`, {
      scheduledAt: '2026-10-20T09:00:00-03:00',
    });

    expect(inThePast.body.error?.code).toBe('APPOINTMENT_TIME_PASSED');
    expect(byDesk.status).toBe(200);
    expect(await listView('pending', desk)).toHaveLength(0);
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

  describe('search', () => {
    const search = async (text: string, params = 'view=pending', caller = owner) => {
      const result = await caller(
        'GET',
        `/api/appointments?${params}&search=${encodeURIComponent(text)}`
      );
      expect(result.status).toBe(200);
      const page = result.body.data as {
        data: { customer: { name: string } }[];
        total: number;
      };
      return { names: page.data.map(({ customer }) => customer.name), total: page.total };
    };

    beforeEach(async () => {
      await requestVisit();
      const beto = idOf(
        (await owner('POST', '/api/customers', { name: 'Beto Ruiz', phone: '0981 123 456' })).body
      );
      const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
        customerId: beto,
        make: 'Kia',
        model: 'Rio',
        plate: 'XYZ 987',
      });
      const betoToken = await signInCustomer(beto);
      for (const preferredDate of ['2026-10-21', '2026-10-22']) {
        await portal(
          'POST',
          '',
          { vehicleId: idOf(vehicle.body), preferredDate, preferredSlot: 'morning' },
          betoToken
        );
      }
    });

    it.each(['beto', 'RUIZ', '0981123456', '+595 981 123456', '123-456', 'xyz987', 'yz 98'])(
      'finds the customer by "%s"',
      async (text) => {
        expect(await search(text)).toEqual({ names: ['Beto Ruiz', 'Beto Ruiz'], total: 2 });
      }
    );

    it.each(['+595 98', '+595', '00595 981 12'])('finds a half-typed phone "%s"', async (text) => {
      expect((await search(text)).names).toContain('Beto Ruiz');
    });

    it.each(['maria nunez', 'MARÍA', 'Núñez', 'NUNEZ AGU', 'agüero', 'maría'.normalize('NFD')])(
      'ignores accents, ñ and diaeresis in "%s"',
      async (text) => {
        const maria = idOf(
          (await owner('POST', '/api/customers', { name: 'María Núñez Agüero' })).body
        );
        const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
          customerId: maria,
          make: 'Fiat',
          model: 'Uno',
          plate: 'QWE 111',
        });
        await portal(
          'POST',
          '',
          { vehicleId: idOf(vehicle.body), preferredDate: '2026-10-23', preferredSlot: 'morning' },
          await signInCustomer(maria)
        );

        expect(await search(text)).toEqual({ names: ['María Núñez Agüero'], total: 1 });
      }
    );

    it('does not read the digits of a plate as a phone', async () => {
      expect(await search('AB123CD')).toEqual({ names: ['Ana Pérez'], total: 1 });
    });

    it('finds nothing for a text nobody matches, and everything without one', async () => {
      expect((await search('nadie')).total).toBe(0);
      expect((await search('-')).total).toBe(0);
      expect((await search('  ')).total).toBe(3);
    });

    it('counts and pages only what it found', async () => {
      const secondPage = await search('beto', 'view=pending&pageSize=1&page=2');
      expect(secondPage).toEqual({ names: ['Beto Ruiz'], total: 2 });
    });

    it('stays within the view', async () => {
      const [first] = await listView('pending');
      await owner('POST', `/api/appointments/${first?.id ?? ''}/decline`, {});

      expect((await search('ana')).total).toBe(0);
      expect((await search('ana', 'view=upcoming')).total).toBe(0);
      expect((await search('ana', 'view=past')).names).toEqual(['Ana Pérez']);
    });

    it("never finds another shop's appointments", async () => {
      const otherShop = await testApp.signInAs('owner@shop-2.test');
      for (const text of ['beto', '0981123456', 'XYZ987']) {
        expect((await search(text, 'view=pending', otherShop)).total).toBe(0);
      }
    });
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
