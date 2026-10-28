import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, photoFile, type ApiCaller } from '../test-support/create-test-app.js';

// Drives the order photo service through the public routes, the way the web uses it.

interface PhotoBody {
  id: string;
  slot: string | null;
  zone: string | null;
}

const OWNER = 'owner@shop-1.test';

describe('service order photo zones', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let orderId: string;
  let vehicleId: string;

  const form = (fields: Record<string, string> = {}) => {
    const data = new FormData();
    data.append('file', photoFile());
    for (const [name, value] of Object.entries(fields)) {
      data.append(name, value);
    }
    return data;
  };
  const uploadToOrder = (fields?: Record<string, string>) =>
    testApp.uploadAs(OWNER, `/api/service-orders/${orderId}/photos`, form(fields));
  const orderPhotos = async () =>
    (await owner('GET', `/api/service-orders/${orderId}/photos`)).body.data as PhotoBody[];

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs(OWNER);
    const customer = await owner('POST', '/api/customers', { name: 'Ana' });
    const vehicle = await testApp.registerVehicleAs(OWNER, {
      customerId: (customer.body.data as { id: string }).id,
      make: 'Fiat',
      model: 'Cronos',
    });
    vehicleId = (vehicle.body.data as { id: string }).id;
    const order = await owner('POST', '/api/service-orders', { vehicleId });
    orderId = (order.body.data as { id: string }).id;
  });

  it('keeps the zone an order photo was tagged with and lists it back', async () => {
    const { status, body } = await uploadToOrder({ zone: 'front_right_door' });

    expect(status).toBe(201);
    expect((body.data as PhotoBody).zone).toBe('front_right_door');
    expect((await orderPhotos()).map((photo) => photo.zone)).toEqual(['front_right_door']);
  });

  it('refuses an unknown zone with a validation error and stores nothing', async () => {
    await uploadToOrder({ zone: 'hood' });
    const before = (await orderPhotos()).length;

    const refused = await uploadToOrder({ zone: 'engine_bay' });

    expect(refused.status).toBe(400);
    expect(refused.body.error).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(await orderPhotos()).toHaveLength(before);
  });

  it('leaves the zone empty without one and keeps the slot working', async () => {
    const plain = await uploadToOrder();
    const slotted = await uploadToOrder({ slot: 'dashboard' });
    const both = await uploadToOrder({ slot: 'front', zone: 'hood' });

    expect(plain.body.data).toMatchObject({ zone: null, slot: null });
    expect(slotted.body.data).toMatchObject({ zone: null, slot: 'dashboard' });
    expect(both.body.data).toMatchObject({ zone: 'hood', slot: 'front' });
  });

  it('ignores the zone on vehicle photos', async () => {
    const { status, body } = await testApp.uploadAs(
      OWNER,
      `/api/vehicles/${vehicleId}/photos`,
      form({ zone: 'hood' })
    );
    const list = await owner('GET', `/api/vehicles/${vehicleId}/photos`);

    expect(status).toBe(201);
    expect((body.data as PhotoBody).zone).toBeNull();
    expect((list.body.data as PhotoBody[]).map((photo) => photo.zone)).toEqual([null, null]);
  });

  it('refuses an unknown zone on vehicle photos too, and stores nothing', async () => {
    const before = await owner('GET', `/api/vehicles/${vehicleId}/photos`);

    const { status, body } = await testApp.uploadAs(
      OWNER,
      `/api/vehicles/${vehicleId}/photos`,
      form({ zone: 'roof_rack' })
    );
    const after = await owner('GET', `/api/vehicles/${vehicleId}/photos`);

    expect(status).toBe(400);
    expect(body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    expect(after.body.data).toHaveLength((before.body.data as PhotoBody[]).length);
  });
});
