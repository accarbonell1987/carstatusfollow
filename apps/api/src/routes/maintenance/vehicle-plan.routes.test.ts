import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface PlanBody {
  items: {
    serviceType: { id: string; name: string };
    rule: { scope: string; everyDistance: number | null; everyMonths: number | null } | null;
    due: {
      status: string;
      lastDoneAt: string | null;
      lastDoneOdometer: number | null;
      dueOdometer: number | null;
      dueDate: string | null;
    } | null;
  }[];
  excluded: { serviceType: { name: string } }[];
}

/** The shop calendar day, as the API counts it. */
function shopDay(instant: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(instant);
}

describe('vehicle maintenance plan routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let vehicleId: string;
  let oilId: string;
  let brakesId: string;

  const planOf = async (caller: ApiCaller = owner) => {
    const { body } = await caller('GET', `/api/maintenance/vehicles/${vehicleId}/plan`);
    return body.data as PlanBody;
  };
  const itemOf = (plan: PlanBody, serviceTypeId: string) =>
    plan.items.find((item) => item.serviceType.id === serviceTypeId);

  const finishOrder = async (serviceTypeIds: string[], odometerIn: number) => {
    const opened = await owner('POST', '/api/service-orders', { vehicleId, odometerIn });
    const { id } = opened.body.data as { id: string };
    for (const serviceTypeId of serviceTypeIds) {
      await owner('POST', `/api/service-orders/${id}/items`, { kind: 'labor', serviceTypeId });
    }
    await owner('POST', `/api/service-orders/${id}/status`, { status: 'in_progress' });
    await owner('POST', `/api/service-orders/${id}/status`, { status: 'finished' });
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana', phone: '1155550000' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: (customer.body.data as { id: string }).id,
      make: 'Fiat',
      model: 'Cronos',
      plate: 'AB123CD',
    });
    vehicleId = (vehicle.body.data as { id: string }).id;
    const oil = await owner('POST', '/api/service-types', { name: 'Cambio de aceite' });
    oilId = (oil.body.data as { id: string }).id;
    const brakes = await owner('POST', '/api/service-types', { name: 'Frenos' });
    brakesId = (brakes.body.data as { id: string }).id;
    await owner('POST', '/api/maintenance-rules', {
      serviceTypeId: oilId,
      everyDistance: 10000,
      everyMonths: 6,
    });
  });

  it('lists the shop rules that reach the vehicle, without a reminder yet', async () => {
    const plan = await planOf();

    expect(plan.items).toHaveLength(1);
    expect(plan.items[0]).toMatchObject({
      serviceType: { name: 'Cambio de aceite' },
      rule: { scope: 'shop', everyDistance: 10000, everyMonths: 6 },
      due: null,
    });
  });

  it('puts a service on the vehicle and schedules it from the last time', async () => {
    const response = await owner('PUT', `/api/maintenance/vehicles/${vehicleId}/plan/${brakesId}`, {
      everyDistance: 20000,
      everyMonths: null,
      lastDone: { on: '2026-01-10', odometer: 40000 },
    });
    const brakes = itemOf(response.body.data as PlanBody, brakesId);

    expect(response.status).toBe(200);
    expect(brakes).toMatchObject({
      rule: { scope: 'vehicle', everyDistance: 20000, everyMonths: null },
      due: { lastDoneOdometer: 40000, dueOdometer: 60000, dueDate: null },
    });
    expect(brakes?.due?.lastDoneAt?.slice(0, 10)).toBe('2026-01-10');
  });

  it('leaves the shop rule in charge when the intervals are the same', async () => {
    await owner('PUT', `/api/maintenance/vehicles/${vehicleId}/plan/${oilId}`, {
      everyDistance: 5000,
      everyMonths: 6,
    });
    const response = await owner('PUT', `/api/maintenance/vehicles/${vehicleId}/plan/${oilId}`, {
      everyDistance: 10000,
      everyMonths: 6,
    });

    expect(itemOf(response.body.data as PlanBody, oilId)?.rule).toMatchObject({ scope: 'shop' });
  });

  it('keeps the vehicle rule out of the shop plans', async () => {
    await owner('PUT', `/api/maintenance/vehicles/${vehicleId}/plan/${brakesId}`, {
      everyDistance: 20000,
      everyMonths: null,
    });

    const { body } = await owner('GET', '/api/maintenance-rules');

    expect(body.data).toHaveLength(1);
  });

  it('makes an unknown last time due today', async () => {
    const response = await owner(
      'PUT',
      `/api/maintenance/vehicles/${vehicleId}/plan/${oilId}/last-done`,
      { lastDone: null }
    );
    const { body } = await owner('GET', '/api/maintenance/due');

    expect(itemOf(response.body.data as PlanBody, oilId)?.due).toMatchObject({
      status: 'due',
      lastDoneAt: null,
      dueDate: shopDay(new Date()),
    });
    expect((body.data as { data: unknown[] }).data).toHaveLength(1);
  });

  it('refuses a last time in the future', async () => {
    const response = await owner(
      'PUT',
      `/api/maintenance/vehicles/${vehicleId}/plan/${oilId}/last-done`,
      { lastDone: { on: '2999-01-01', odometer: null } }
    );

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'MAINTENANCE_LAST_DONE_IN_FUTURE' } });
  });

  it('asks for the odometer when the service only comes back by distance', async () => {
    const response = await owner('PUT', `/api/maintenance/vehicles/${vehicleId}/plan/${brakesId}`, {
      everyDistance: 20000,
      everyMonths: null,
      lastDone: { on: '2026-01-10', odometer: null },
    });

    expect(response.body).toMatchObject({ error: { code: 'MAINTENANCE_ODOMETER_REQUIRED' } });
  });

  it('refuses a last time for a service the vehicle does not follow', async () => {
    const response = await owner(
      'PUT',
      `/api/maintenance/vehicles/${vehicleId}/plan/${brakesId}/last-done`,
      { lastDone: null }
    );

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ error: { code: 'MAINTENANCE_NO_RULE' } });
  });

  it('takes a shop service off the vehicle, even when an order with it finishes', async () => {
    await finishOrder([oilId], 45000);

    const removed = await owner('DELETE', `/api/maintenance/vehicles/${vehicleId}/plan/${oilId}`);
    await finishOrder([oilId], 46000);
    const plan = await planOf();

    expect((removed.body.data as PlanBody).items).toEqual([]);
    expect(plan.items).toEqual([]);
    expect(plan.excluded).toMatchObject([{ serviceType: { name: 'Cambio de aceite' } }]);
  });

  it('puts back a service taken off the vehicle', async () => {
    await owner('DELETE', `/api/maintenance/vehicles/${vehicleId}/plan/${oilId}`);

    const response = await owner(
      'POST',
      `/api/maintenance/vehicles/${vehicleId}/plan/${oilId}/restore`
    );
    const plan = response.body.data as PlanBody;

    expect(plan.excluded).toEqual([]);
    expect(itemOf(plan, oilId)?.rule).toMatchObject({ scope: 'shop' });
  });

  it('lets the front desk change the plan', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');

    const response = await desk('PUT', `/api/maintenance/vehicles/${vehicleId}/plan/${brakesId}`, {
      everyDistance: null,
      everyMonths: 12,
    });

    expect(response.status).toBe(200);
  });

  it('does not show another shop vehicle', async () => {
    const other = await testApp.signInAs('owner@shop-2.test');

    const { status } = await other('GET', `/api/maintenance/vehicles/${vehicleId}/plan`);

    expect(status).toBe(404);
  });
});
