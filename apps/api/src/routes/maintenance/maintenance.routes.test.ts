import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface DueBody {
  id: string;
  status: string;
  serviceType: { name: string };
  customer: { name: string; phone: string | null };
  lastDoneOdometer: number | null;
  dueOdometer: number | null;
  dueDate: string | null;
  distanceLeft: number | null;
  daysLeft: number | null;
  snoozed: boolean;
  snoozedUntil: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The shop calendar day, as the API counts it. */
function shopDay(instant: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(instant);
}

describe('maintenance routes', () => {
  let clock: Date;
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let vehicleId: string;
  let oilId: string;

  const dueList = async (query = '') => {
    const { body } = await owner('GET', `/api/maintenance/due${query}`);
    return (body.data as { data: DueBody[] }).data;
  };

  /** Opens an order with the given services and walks it to finished. */
  const finishOrder = async (serviceTypeIds: string[], odometerIn?: number) => {
    const opened = await owner('POST', '/api/service-orders', { vehicleId, odometerIn });
    const { id } = opened.body.data as { id: string };
    for (const serviceTypeId of serviceTypeIds) {
      await owner('POST', `/api/service-orders/${id}/items`, { kind: 'labor', serviceTypeId });
    }
    await owner('POST', `/api/service-orders/${id}/status`, { status: 'in_progress' });
    return owner('POST', `/api/service-orders/${id}/status`, { status: 'finished' });
  };

  beforeEach(async () => {
    clock = new Date();
    testApp = await createTestApp({ now: () => clock });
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
    await owner('POST', '/api/maintenance-rules', {
      serviceTypeId: oilId,
      everyDistance: 10000,
      everyMonths: 6,
    });
  });

  it('writes the next service when an order with a planned service finishes', async () => {
    const finished = await finishOrder([oilId], 45200);

    const upcoming = await dueList('?view=upcoming');

    expect(finished.status).toBe(200);
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0]).toMatchObject({
      status: 'upcoming',
      serviceType: { name: 'Cambio de aceite' },
      customer: { name: 'Ana', phone: '1155550000' },
      lastDoneOdometer: 45200,
      dueOdometer: 55200,
      distanceLeft: 10000,
    });
    expect(upcoming[0]?.dueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(await dueList()).toEqual([]);
  });

  it('writes nothing for services without a rule', async () => {
    const brakes = await owner('POST', '/api/service-types', { name: 'Frenos' });

    await finishOrder([(brakes.body.data as { id: string }).id], 45200);

    expect(await dueList('?view=all')).toEqual([]);
  });

  it('puts a vehicle on the call list as its odometer gets close', async () => {
    await finishOrder([oilId], 45200);

    await owner('POST', '/api/service-orders', { vehicleId, odometerIn: 54900 });
    const [due] = await dueList();

    expect(due).toMatchObject({ status: 'due', distanceLeft: 300 });
  });

  it('turns overdue once the due date passes', async () => {
    await finishOrder([oilId], 45200);
    const [written] = await dueList('?view=upcoming');

    clock = new Date(Date.parse(`${written?.dueDate ?? ''}T15:00:00Z`) + DAY_MS);
    const [due] = await dueList();

    expect(due).toMatchObject({ status: 'overdue', daysLeft: -1 });
  });

  it('postpones a reminder off the call list and brings it back', async () => {
    await finishOrder([oilId], 45200);
    await owner('POST', '/api/service-orders', { vehicleId, odometerIn: 56000 });
    const [due] = await dueList();
    const tomorrow = shopDay(new Date(clock.getTime() + DAY_MS));

    const snoozed = await owner('POST', `/api/maintenance/due/${due?.id ?? ''}/snooze`, {
      until: tomorrow,
    });
    const callListWhileSnoozed = await dueList();
    const snoozedList = await dueList('?view=snoozed');
    clock = new Date(clock.getTime() + 2 * DAY_MS);
    const callListLater = await dueList();

    expect(snoozed.body.data).toMatchObject({ snoozed: true, snoozedUntil: tomorrow });
    expect(callListWhileSnoozed).toEqual([]);
    expect(snoozedList).toHaveLength(1);
    expect(callListLater).toHaveLength(1);
  });

  it('only postpones to a later day', async () => {
    await finishOrder([oilId], 45200);
    const [due] = await dueList('?view=upcoming');

    const { status } = await owner('POST', `/api/maintenance/due/${due?.id ?? ''}/snooze`, {
      until: shopDay(clock),
    });

    expect(status).toBe(400);
  });

  it('a newer service replaces the reminder and clears the snooze', async () => {
    await finishOrder([oilId], 45200);
    const [first] = await dueList('?view=upcoming');
    await owner('POST', `/api/maintenance/due/${first?.id ?? ''}/snooze`, {
      until: shopDay(new Date(clock.getTime() + 30 * DAY_MS)),
    });

    await finishOrder([oilId], 55000);
    const all = await dueList('?view=all');

    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ dueOdometer: 65000, snoozed: false, snoozedUntil: null });
  });

  it('dismisses a reminder', async () => {
    await finishOrder([oilId], 45200);
    const [due] = await dueList('?view=upcoming');

    const { status } = await owner('DELETE', `/api/maintenance/due/${due?.id ?? ''}`);

    expect(status).toBe(200);
    expect(await dueList('?view=all')).toEqual([]);
  });

  it('uses the shop window to decide what is due', async () => {
    await finishOrder([oilId], 45200);
    await owner('POST', '/api/service-orders', { vehicleId, odometerIn: 53000 });

    const before = await dueList();
    const updated = await owner('PUT', '/api/maintenance/settings', {
      reminderDistanceWindow: 3000,
      reminderDaysWindow: 15,
    });
    const after = await dueList();

    expect(before).toEqual([]);
    expect(updated.body.data).toMatchObject({ reminderDistanceWindow: 3000 });
    expect(after).toHaveLength(1);
  });

  it('keeps shops apart and leaves the thresholds to the owner', async () => {
    await finishOrder([oilId], 45200);
    const [due] = await dueList('?view=upcoming');
    const otherShop = await testApp.signInAs('owner@shop-2.test');
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');

    const foreignList = await otherShop('GET', '/api/maintenance/due?view=all');
    const foreignDismiss = await otherShop('DELETE', `/api/maintenance/due/${due?.id ?? ''}`);
    const mechanicSettings = await mechanic('PUT', '/api/maintenance/settings', {
      reminderDistanceWindow: 1,
      reminderDaysWindow: 1,
    });

    expect((foreignList.body.data as { total: number }).total).toBe(0);
    expect(foreignDismiss.status).toBe(404);
    expect(mechanicSettings.status).toBe(403);
  });
});
