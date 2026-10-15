import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface VehicleBody {
  id: string;
  plate: string | null;
  vin: string | null;
  customer: { name: string };
}

describe('vehicle routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let customerId: string;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    const created = await owner('POST', '/api/customers', { name: 'María González' });
    customerId = (created.body.data as { id: string }).id;
  });

  it('creates a vehicle with a normalized plate and VIN and its owner', async () => {
    const { status, body } = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Toyota',
      model: 'Hilux',
      year: 2020,
      plate: 'ab 123-cd',
      vin: '8ajfa22g0l1234567',
    });

    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      plate: 'AB123CD',
      vin: '8AJFA22G0L1234567',
      type: 'car',
      usageUnit: 'km',
      currentOdometer: 0,
      customer: { id: customerId, name: 'María González' },
    });
  });

  it('refuses a plate another vehicle of the shop already has', async () => {
    await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Uno',
      plate: 'AB123CD',
    });

    const duplicate = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Ford',
      model: 'Ka',
      plate: 'ab-123-cd',
    });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error?.code).toBe('PLATE_TAKEN');
  });

  it('lets a vehicle keep its own plate when it is updated', async () => {
    const created = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Uno',
      plate: 'AB123CD',
    });
    const { id } = created.body.data as VehicleBody;

    const updated = await owner('PUT', `/api/vehicles/${id}`, {
      plate: 'AB 123 CD',
      color: 'Rojo',
    });

    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ plate: 'AB123CD', color: 'Rojo', model: 'Uno' });
  });

  it('refuses an owner from another shop', async () => {
    const response = await testApp.registerVehicleAs('owner@shop-2.test', {
      customerId,
      make: 'Fiat',
      model: 'Uno',
    });

    expect(response.status).toBe(404);
  });

  it('searches by plate however it is typed, by make and by owner name', async () => {
    await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Uno',
      plate: 'AB123CD',
    });
    await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Ford',
      model: 'Ranger',
      plate: 'XYZ999',
    });

    const search = async (text: string) => {
      const { body } = await owner(
        'GET',
        `/api/vehicles/filter?search=${encodeURIComponent(text)}`
      );
      return (body.data as { data: VehicleBody[] }).data.map((vehicle) => vehicle.plate);
    };

    expect(await search('ab 123')).toEqual(['AB123CD']);
    expect(await search('ranger')).toEqual(['XYZ999']);
    expect(await search('gonzález')).toHaveLength(2);
  });

  it('filters by customer', async () => {
    const other = await owner('POST', '/api/customers', { name: 'Bruno' });
    const otherId = (other.body.data as { id: string }).id;
    await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Uno',
    });
    await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: otherId,
      make: 'Ford',
      model: 'Ka',
    });

    const { body } = await owner('GET', `/api/vehicles?customerId=${otherId}`);

    expect(
      (body.data as { data: VehicleBody[] }).data.map((vehicle) => vehicle.customer.name)
    ).toEqual(['Bruno']);
  });

  it('lets only the owner delete', async () => {
    const created = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Fiat',
      model: 'Uno',
    });
    const { id } = created.body.data as VehicleBody;
    const desk = await testApp.signInAs('desk@shop-1.test');

    expect((await desk('DELETE', `/api/vehicles/${id}`)).status).toBe(403);
    expect((await owner('DELETE', `/api/vehicles/${id}`)).status).toBe(200);
    expect((await owner('GET', `/api/vehicles/${id}`)).status).toBe(404);
  });
});
