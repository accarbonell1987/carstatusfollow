import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

describe('service order intake routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let desk: ApiCaller;
  let vehicleId: string;

  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    desk = await testApp.signInAs('desk@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: idOf(customer.body),
      make: 'Toyota',
      model: 'Corolla',
      plate: 'AB123CD',
    });
    vehicleId = idOf(vehicle.body);
  });

  it('has nothing until someone writes it down', async () => {
    const order = await desk('POST', '/api/service-orders', { vehicleId });

    const { status, body } = await desk('GET', `/api/service-orders/${idOf(order.body)}/intake`);

    expect(status).toBe(200);
    expect(body.data).toBeNull();
  });

  it('saves what the advisor wrote at the counter, signed by them', async () => {
    const order = await desk('POST', '/api/service-orders', { vehicleId });
    const path = `/api/service-orders/${idOf(order.body)}/intake`;

    const saved = await desk('PUT', path, {
      fuelLevel: 'quarter',
      priorDamage: '  Raspón en el paragolpes trasero ',
      belongings: '',
      warningLights: ['oil', 'check_engine', 'oil'],
    });
    const read = await owner('GET', path);

    expect(saved.status).toBe(200);
    expect(read.body.data).toMatchObject({
      fuelLevel: 'quarter',
      priorDamage: 'Raspón en el paragolpes trasero',
      belongings: null,
      warningLights: ['check_engine', 'oil'],
      observations: null,
      transcript: null,
      source: 'manual',
      updatedBy: { id: 'user-2' },
    });
  });

  it('replaces the whole record on each save', async () => {
    const order = await desk('POST', '/api/service-orders', { vehicleId });
    const path = `/api/service-orders/${idOf(order.body)}/intake`;
    await desk('PUT', path, { fuelLevel: 'full', observations: 'Llave de rueda en el baúl' });

    const { body } = await desk('PUT', path, { fuelLevel: 'half' });

    expect(body.data).toMatchObject({ fuelLevel: 'half', observations: null });
  });

  it('takes the reception record together with the new order', async () => {
    const order = await desk('POST', '/api/service-orders', {
      vehicleId,
      complaint: 'Ruido adelante al frenar',
      intake: { fuelLevel: 'three_quarters', warningLights: ['abs'] },
    });

    const { body } = await owner('GET', `/api/service-orders/${idOf(order.body)}/intake`);

    expect(order.status).toBe(201);
    expect(body.data).toMatchObject({
      fuelLevel: 'three_quarters',
      warningLights: ['abs'],
      updatedBy: { id: 'user-2' },
    });
  });

  it('rejects lights and fuel levels it does not know', async () => {
    const order = await desk('POST', '/api/service-orders', { vehicleId });
    const path = `/api/service-orders/${idOf(order.body)}/intake`;

    expect((await desk('PUT', path, { fuelLevel: 'a lot' })).status).toBe(400);
    expect((await desk('PUT', path, { warningLights: ['disco'] })).status).toBe(400);
  });

  describe('damage zones', () => {
    let path: string;

    beforeEach(async () => {
      const order = await desk('POST', '/api/service-orders', { vehicleId });
      path = `/api/service-orders/${idOf(order.body)}/intake`;
    });

    it('saves marks by zone with their note and returns them on read', async () => {
      const saved = await desk('PUT', path, {
        priorDamage: 'Golpes varios',
        damageZones: [
          { zone: 'rear_bumper', note: ' Raspón profundo ' },
          { zone: 'hood', note: 'Abolladura chica' },
        ],
      });
      const read = await owner('GET', path);

      expect(saved.status).toBe(200);
      expect(read.body.data).toMatchObject({
        priorDamage: 'Golpes varios',
        damageZones: [
          { zone: 'hood', note: 'Abolladura chica' },
          { zone: 'rear_bumper', note: 'Raspón profundo' },
        ],
      });
    });

    it('keeps working without the field: no marks', async () => {
      const saved = await desk('PUT', path, { fuelLevel: 'half' });

      expect(saved.status).toBe(200);
      expect(saved.body.data).toMatchObject({ damageZones: [] });
    });

    it('replaces the marks on each save', async () => {
      await desk('PUT', path, { damageZones: [{ zone: 'roof', note: 'Granizo' }] });

      const { body } = await desk('PUT', path, { fuelLevel: 'full' });

      expect(body.data).toMatchObject({ damageZones: [] });
    });

    it('accepts marks when the order opens', async () => {
      const order = await desk('POST', '/api/service-orders', {
        vehicleId,
        intake: { damageZones: [{ zone: 'trunk', note: 'Tapa rayada' }] },
      });

      const { body } = await owner('GET', `/api/service-orders/${idOf(order.body)}/intake`);

      expect(body.data).toMatchObject({ damageZones: [{ zone: 'trunk', note: 'Tapa rayada' }] });
    });

    it('rejects unknown zones, repeated zones and long notes', async () => {
      const unknown = await desk('PUT', path, { damageZones: [{ zone: 'wing', note: 'x' }] });
      const repeated = await desk('PUT', path, {
        damageZones: [
          { zone: 'hood', note: 'a' },
          { zone: 'hood', note: 'b' },
        ],
      });
      const long = await desk('PUT', path, {
        damageZones: [{ zone: 'hood', note: 'x'.repeat(201) }],
      });

      expect([unknown.status, repeated.status, long.status]).toEqual([400, 400, 400]);
    });
  });

  it('keeps shops apart', async () => {
    const order = await desk('POST', '/api/service-orders', { vehicleId });
    const path = `/api/service-orders/${idOf(order.body)}/intake`;
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    expect((await otherShop('GET', path)).status).toBe(404);
    expect((await otherShop('PUT', path, { fuelLevel: 'full' })).status).toBe(404);
  });
});
