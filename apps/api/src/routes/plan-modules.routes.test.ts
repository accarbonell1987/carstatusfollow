import { beforeEach, describe, expect, it } from 'vitest';

import { PLAN_MODULES, type PlanModule } from '../domain/plan.js';
import { createTestApp, type ApiCaller } from '../test-support/create-test-app.js';

/** What each plan opens, across routes: the base always, the rest only when the plan has it. */
describe('plan modules', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  // Mutated in place to change the plan mid-test: the app reads it on every request.
  let modules: PlanModule[];
  let customerId: string;
  let vehicleId: string;

  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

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

  const setPlan = (...included: PlanModule[]) => {
    modules.splice(0, modules.length, ...included);
  };

  beforeEach(async () => {
    modules = [...PLAN_MODULES];
    testApp = await createTestApp({ modules });
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', {
      name: 'Ana Pérez',
      email: 'ana@example.com',
      notifyOptIn: true,
    });
    customerId = idOf(customer.body);
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Cronos',
      plate: 'AB123CD',
    });
    vehicleId = idOf(vehicle.body);
  });

  it('tells the web what the plan includes', async () => {
    setPlan('workshop', 'portal');
    testApp.authRepository.profiles.push({
      user: { id: 'user-1', email: 'owner@shop-1.test', name: 'Dueño' },
      shop: { id: 'shop-1', name: 'Shop 1', slug: 'shop-1', currency: 'ARS', logoUrl: null },
      role: 'owner',
    });

    const profile = await owner('GET', '/api/auth/me');

    expect(profile.body.data).toMatchObject({ modules: ['workshop', 'portal'] });
  });

  it('keeps the base open and refuses the rest on the basic plan, even to the owner', async () => {
    setPlan('workshop');

    expect((await owner('GET', '/api/vehicles')).status).toBe(200);
    for (const path of [
      '/api/repair-jobs',
      '/api/repair-templates',
      '/api/maintenance-rules',
      '/api/maintenance',
      '/api/appointments',
    ]) {
      const response = await owner('GET', path);
      expect({ path, status: response.status, code: response.body.error?.code }).toEqual({
        path,
        status: 403,
        code: 'MODULE_NOT_IN_PLAN',
      });
    }
    const link = await owner('POST', `/api/customers/${customerId}/portal-link`);
    expect(link.body.error?.code).toBe('MODULE_NOT_IN_PLAN');
  });

  it('leaves turnos and reminders out of the dashboard on the basic plan', async () => {
    setPlan('workshop');

    const summary = (await owner('GET', '/api/dashboard')).body.data as {
      stats: { agenda: unknown; maintenance: unknown };
      repairs: unknown[];
    };

    expect(summary.stats.agenda).toBeNull();
    expect(summary.stats.maintenance).toBeNull();
    expect(summary.repairs).toEqual([]);
  });

  it('opens repairs only with them in the plan', async () => {
    setPlan('workshop', 'portal', 'maintenance');
    expect((await owner('GET', '/api/repair-jobs')).status).toBe(403);

    setPlan(...PLAN_MODULES);
    expect((await owner('GET', '/api/repair-jobs')).status).toBe(200);
  });

  it('sends no status email without the portal', async () => {
    setPlan('workshop');
    const order = await owner('POST', '/api/service-orders', { vehicleId });

    await owner('POST', `/api/service-orders/${idOf(order.body)}/status`, {
      status: 'in_progress',
    });

    expect(testApp.mailer.sent).toEqual([]);
  });

  it('closes the customer portal while the plan lacks it and reopens it after', async () => {
    const link = await owner('POST', `/api/customers/${customerId}/portal-link`);
    const token =
      ((link.body.data as { url: string }).url.split('/portal/link/')[1] ?? '').split('?')[0] ?? '';
    const session = await portal('POST', '/sessions', undefined, { token });
    const accessToken = (session.body.data as { accessToken: string }).accessToken;

    setPlan('workshop');
    const closed = await portal('GET', '/me', accessToken);
    expect(closed.status).toBe(403);
    expect(closed.body.error?.code).toBe('MODULE_NOT_IN_PLAN');
    expect((await portal('POST', '/sessions', undefined, { token })).status).toBe(403);

    setPlan(...PLAN_MODULES);
    expect((await portal('GET', '/me', accessToken)).status).toBe(200);
  });
});
