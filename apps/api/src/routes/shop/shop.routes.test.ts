import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

const profile = {
  name: '  CBEN Service ',
  slogan: 'Todo en un solo lugar',
  address: 'Félix Bogado 545 casi Haití',
  phone: '0974 110-217',
  location: { latitude: -25.30401914925887, longitude: -57.631874731940364 },
};

describe('shop routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
  });

  it('starts with only the name and the shop defaults', async () => {
    const shop = await owner('GET', '/api/shop');

    expect(shop.status).toBe(200);
    expect(shop.body.data).toEqual({
      name: 'Taller shop-1',
      slogan: null,
      address: null,
      phone: null,
      location: null,
      currency: 'ARS',
      timezone: 'America/Argentina/Buenos_Aires',
    });
  });

  it('lets the owner change the profile customers see', async () => {
    const updated = await owner('PUT', '/api/shop', profile);
    const read = await owner('GET', '/api/shop');

    expect(updated.status).toBe(200);
    expect(read.body.data).toEqual({
      ...profile,
      name: 'CBEN Service',
      currency: 'ARS',
      timezone: 'America/Argentina/Buenos_Aires',
    });
  });

  it('clears blank fields and the map location', async () => {
    await owner('PUT', '/api/shop', profile);

    const cleared = await owner('PUT', '/api/shop', {
      name: 'CBEN Service',
      slogan: '   ',
      address: '',
      phone: null,
      location: null,
    });

    expect(cleared.body.data).toMatchObject({
      slogan: null,
      address: null,
      phone: null,
      location: null,
    });
  });

  it('rejects a missing name and coordinates off the map', async () => {
    const noName = await owner('PUT', '/api/shop', { ...profile, name: '  ' });
    const offMap = await owner('PUT', '/api/shop', {
      ...profile,
      location: { latitude: -95, longitude: -57.6 },
    });
    const halfLocation = await owner('PUT', '/api/shop', {
      ...profile,
      location: { latitude: -25.3 },
    });

    expect(noName.status).toBe(400);
    expect(offMap.status).toBe(400);
    expect(halfLocation.status).toBe(400);
    expect((await owner('GET', '/api/shop')).body.data).toMatchObject({ name: 'Taller shop-1' });
  });

  it('leaves the profile to the owner and keeps shops apart', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    const deskRead = await desk('GET', '/api/shop');
    const deskUpdate = await desk('PUT', '/api/shop', profile);
    await otherShop('PUT', '/api/shop', profile);

    expect(deskRead.status).toBe(200);
    expect(deskUpdate.status).toBe(403);
    expect((await owner('GET', '/api/shop')).body.data).toMatchObject({ name: 'Taller shop-1' });
  });
});
