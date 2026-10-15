import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

describe('vehicle catalog routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let mechanic: ApiCaller;

  const registerVehicle = async (email: string, vehicle: Record<string, unknown>) => {
    const owner = await testApp.signInAs(email);
    const customer = await owner('POST', '/api/customers', { name: 'Cliente' });
    const { id: customerId } = customer.body.data as { id: string };
    await testApp.registerVehicleAs(email, { customerId, ...vehicle });
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    await testApp.vehicleCatalogRepository.addEntries([
      { make: 'Toyota', models: { car: ['Hilux', 'Corolla'], van: ['Hiace'] } },
      { make: 'Kenton', models: { motorcycle: [] } },
      { make: 'Scania', models: { truck: ['R'] } },
    ]);
    mechanic = await testApp.signInAs('mechanic@shop-1.test');
  });

  it('suggests the makes of the vehicle type, for any signed-in staff member', async () => {
    const cars = await mechanic('GET', '/api/vehicle-catalog/makes?type=car');
    const motorcycles = await mechanic('GET', '/api/vehicle-catalog/makes?type=motorcycle&q=');

    expect(cars.status).toBe(200);
    expect(cars.body.data).toEqual(['Toyota']);
    expect(motorcycles.body.data).toEqual(['Kenton']);
  });

  it('suggests every make for machinery, which the catalog does not classify', async () => {
    const { body } = await mechanic('GET', '/api/vehicle-catalog/makes?type=machinery');

    expect(body.data).toEqual(['Kenton', 'Scania', 'Toyota']);
  });

  it("adds the shop's own makes, deduped case-insensitively with the catalog's spelling", async () => {
    await registerVehicle('owner@shop-1.test', { type: 'car', make: 'TOYOTA', model: 'Etios' });
    await registerVehicle('owner@shop-1.test', { type: 'car', make: 'Tata', model: 'Nano' });
    await registerVehicle('owner@shop-2.test', { type: 'car', make: 'Talbot', model: 'Horizon' });

    const { body } = await mechanic('GET', '/api/vehicle-catalog/makes?type=car&q=t');

    // Talbot belongs to another shop: suggestions never leak what other shops typed.
    expect(body.data).toEqual(['Tata', 'Toyota']);
  });

  it("suggests a make's models for the vehicle type, merged with the shop's", async () => {
    await registerVehicle('owner@shop-1.test', { type: 'car', make: 'toyota', model: 'Etios' });
    await registerVehicle('owner@shop-1.test', { type: 'car', make: 'Toyota', model: 'HILUX' });

    const cars = await mechanic('GET', '/api/vehicle-catalog/models?make=TOYOTA&type=car');
    const search = await mechanic('GET', '/api/vehicle-catalog/models?make=Toyota&type=car&q=hi');
    const vans = await mechanic('GET', '/api/vehicle-catalog/models?make=Toyota&type=van');

    expect(cars.body.data).toEqual(['Corolla', 'Etios', 'Hilux']);
    expect(search.body.data).toEqual(['Hilux']);
    expect(vans.body.data).toEqual(['Hiace']);
  });

  it('requires a make for models and a signed-in user for both', async () => {
    const withoutMake = await mechanic('GET', '/api/vehicle-catalog/models?type=car');
    const anonymous = await testApp.app.request('/api/vehicle-catalog/makes');

    expect(withoutMake.status).toBe(400);
    expect(anonymous.status).toBe(401);
  });
});
