import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface RuleBody {
  id: string;
  serviceType: { id: string; name: string };
  vehicleType: string | null;
  everyDistance: number | null;
  everyMonths: number | null;
  active: boolean;
}

describe('maintenance rule routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let oilId: string;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    const oil = await owner('POST', '/api/service-types', { name: 'Cambio de aceite' });
    oilId = (oil.body.data as { id: string }).id;
  });

  it('creates a shop-wide rule and lists it with the service name', async () => {
    const created = await owner('POST', '/api/maintenance-rules', {
      serviceTypeId: oilId,
      everyDistance: 10000,
      everyMonths: 6,
    });
    const list = await owner('GET', '/api/maintenance-rules');

    expect(created.status).toBe(201);
    expect(list.body.data as RuleBody[]).toEqual([
      expect.objectContaining({
        serviceType: { id: oilId, name: 'Cambio de aceite' },
        vehicleType: null,
        everyDistance: 10000,
        everyMonths: 6,
        active: true,
      }),
    ]);
  });

  it('needs a distance or a number of months', async () => {
    const { status, body } = await owner('POST', '/api/maintenance-rules', {
      serviceTypeId: oilId,
    });

    expect(status).toBe(400);
    expect(body.error?.code).toBe('MAINTENANCE_RULE_NO_INTERVAL');
  });

  it('refuses a second rule for the same service and vehicle type', async () => {
    await owner('POST', '/api/maintenance-rules', { serviceTypeId: oilId, everyMonths: 6 });
    const forTrucks = await owner('POST', '/api/maintenance-rules', {
      serviceTypeId: oilId,
      vehicleType: 'truck',
      everyDistance: 20000,
    });

    const again = await owner('POST', '/api/maintenance-rules', {
      serviceTypeId: oilId,
      everyMonths: 12,
    });

    expect(forTrucks.status).toBe(201);
    expect(again.status).toBe(409);
    expect(again.body.error?.code).toBe('MAINTENANCE_RULE_SCOPE_TAKEN');
  });

  it('updates only the fields sent and keeps an interval', async () => {
    const created = await owner('POST', '/api/maintenance-rules', {
      serviceTypeId: oilId,
      everyDistance: 10000,
    });
    const { id } = created.body.data as RuleBody;

    const updated = await owner('PUT', `/api/maintenance-rules/${id}`, { everyMonths: 6 });
    const emptied = await owner('PUT', `/api/maintenance-rules/${id}`, {
      everyDistance: null,
      everyMonths: null,
    });

    expect(updated.body.data).toMatchObject({ everyDistance: 10000, everyMonths: 6 });
    expect(emptied.body.error?.code).toBe('MAINTENANCE_RULE_NO_INTERVAL');
  });

  it('leaves writing to the owner and keeps shops apart', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    const byDesk = await desk('POST', '/api/maintenance-rules', {
      serviceTypeId: oilId,
      everyMonths: 6,
    });
    const withForeignService = await otherShop('POST', '/api/maintenance-rules', {
      serviceTypeId: oilId,
      everyMonths: 6,
    });

    expect(byDesk.status).toBe(403);
    expect(withForeignService.status).toBe(404);
  });
});
