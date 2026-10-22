import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

describe('vehicle filters', () => {
  let owner: ApiCaller;

  const plates = async (query: string) => {
    const { body } = await owner('GET', `/api/vehicles/filter?page=1&pageSize=20&${query}`);
    return (body.data as { data: { plate: string }[] }).data.map((vehicle) => vehicle.plate).sort();
  };

  beforeEach(async () => {
    const testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
    const customerId = (customer.body.data as { id: string }).id;
    const register = (plate: string, fields: Record<string, unknown>) =>
      testApp.registerVehicleAs('owner@shop-1.test', {
        customerId,
        make: 'Toyota',
        model: 'Hilux',
        plate,
        ...fields,
      });
    const old = await register('OLD111', { year: 2008, currentOdometer: 310000 });
    await register('MID222', { year: 2016, currentOdometer: 120000 });
    await register('NEW333', { year: 2023, currentOdometer: 15000, type: 'motorcycle' });
    await owner('POST', '/api/service-orders', {
      vehicleId: (old.body.data as { id: string }).id,
    });
  });

  it('narrows by year and odometer, both ends inclusive', async () => {
    expect(await plates('yearMin=2016')).toEqual(['MID222', 'NEW333']);
    expect(await plates('yearMax=2016&odometerMin=120000')).toEqual(['MID222', 'OLD111']);
    expect(await plates('odometerMax=119999')).toEqual(['NEW333']);
  });

  it('narrows by type and by a recent visit', async () => {
    expect(await plates('type=motorcycle')).toEqual(['NEW333']);
    expect(await plates(`visitedSince=${new Date(Date.now() - 60_000).toISOString()}`)).toEqual([
      'OLD111',
    ]);
  });

  it('rejects a filter that is not a number', async () => {
    const { status } = await owner('GET', '/api/vehicles/filter?page=1&pageSize=20&yearMin=new');

    expect(status).toBe(400);
  });
});
