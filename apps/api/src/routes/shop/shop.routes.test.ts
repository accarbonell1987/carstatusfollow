import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, photoFile, type ApiCaller } from '../../test-support/create-test-app.js';

const profile = {
  name: '  CBEN Service ',
  slogan: 'Todo en un solo lugar',
  address: 'Félix Bogado 545 casi Haití',
  phone: '0974 110-217',
  email: 'hola@cben.com.py',
  website: 'https://cben.com.py',
  location: { latitude: -25.30401914925887, longitude: -57.631874731940364 },
};

const defaults = {
  currency: 'ARS',
  timezone: 'America/Argentina/Buenos_Aires',
  logoUrl: null,
};

describe('shop routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
  });

  const uploadLogo = (email: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return testApp.uploadAs(email, '/api/shop/logo', form);
  };

  it('starts with only the name and the shop defaults', async () => {
    const shop = await owner('GET', '/api/shop');

    expect(shop.status).toBe(200);
    expect(shop.body.data).toEqual({
      name: 'Taller shop-1',
      slogan: null,
      address: null,
      phone: null,
      email: null,
      website: null,
      location: null,
      ...defaults,
    });
  });

  // The name is the organization's, edited in the core-platform hub; a name sent here is ignored.
  it('lets the owner change the profile customers see, but not the name', async () => {
    const updated = await owner('PUT', '/api/shop', profile);
    const read = await owner('GET', '/api/shop');

    expect(updated.status).toBe(200);
    expect(read.body.data).toEqual({ ...profile, name: 'Taller shop-1', ...defaults });
  });

  it('changes currency and timezone only when they are sent', async () => {
    await owner('PUT', '/api/shop', { ...profile, currency: 'PYG', timezone: 'America/Asuncion' });
    const kept = await owner('PUT', '/api/shop', profile);

    expect(kept.body.data).toMatchObject({ currency: 'PYG', timezone: 'America/Asuncion' });
  });

  it('turns a typed site into a link that opens', async () => {
    const updated = await owner('PUT', '/api/shop', { ...profile, website: ' cben.com.py ' });
    const notASite = await owner('PUT', '/api/shop', { ...profile, website: 'cben' });

    expect(updated.body.data).toMatchObject({ website: 'https://cben.com.py' });
    expect(notASite.status).toBe(400);
  });

  it('clears blank fields and the map location', async () => {
    await owner('PUT', '/api/shop', profile);

    const cleared = await owner('PUT', '/api/shop', {
      name: 'CBEN Service',
      slogan: '   ',
      address: '',
      phone: null,
      email: '',
      website: ' ',
      location: null,
    });

    expect(cleared.body.data).toMatchObject({
      slogan: null,
      address: null,
      phone: null,
      email: null,
      website: null,
      location: null,
    });
  });

  it('rejects a bad email, an unknown currency or timezone, and coordinates off the map', async () => {
    const invalid = [
      { ...profile, email: 'hola@' },
      { ...profile, currency: 'XYZ' },
      { ...profile, timezone: 'Mars/Olympus' },
      { ...profile, location: { latitude: -95, longitude: -57.6 } },
      { ...profile, location: { latitude: -25.3 } },
    ];

    for (const body of invalid) {
      expect((await owner('PUT', '/api/shop', body)).status).toBe(400);
    }
    expect((await owner('GET', '/api/shop')).body.data).toMatchObject({ name: 'Taller shop-1' });
  });

  it('leaves the profile to the owner and keeps shops apart', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    const deskRead = await desk('GET', '/api/shop');
    const deskUpdate = await desk('PUT', '/api/shop', profile);
    const deskLogo = await uploadLogo('desk@shop-1.test', photoFile('image/png'));
    await otherShop('PUT', '/api/shop', profile);

    expect(deskRead.status).toBe(200);
    expect(deskUpdate.status).toBe(403);
    expect(deskLogo.status).toBe(403);
    expect((await owner('GET', '/api/shop')).body.data).toMatchObject({ name: 'Taller shop-1' });
  });

  describe('logo', () => {
    const logoPath = (logoUrl: unknown) => String(logoUrl).replace('https://api.test', '');

    it('stores the logo and serves it publicly under a permanent link', async () => {
      const uploaded = await uploadLogo('owner@shop-1.test', photoFile('image/png', 2048));
      const { logoUrl } = uploaded.body.data as { logoUrl: string };

      const served = await testApp.app.request(logoPath(logoUrl));

      expect(uploaded.status).toBe(200);
      expect(logoUrl).toMatch(/^https:\/\/api\.test\/api\/shop-logos\/shop-1\/[\w-]+\.png$/);
      expect((await owner('GET', '/api/shop')).body.data).toMatchObject({ logoUrl });
      expect(served.status).toBe(200);
      expect(served.headers.get('Content-Type')).toBe('image/png');
      expect(served.headers.get('Cache-Control')).toContain('immutable');
      expect((await served.arrayBuffer()).byteLength).toBe(2048);
    });

    it('replaces the file, so the old link stops working', async () => {
      const first = await uploadLogo('owner@shop-1.test', photoFile('image/png'));
      const second = await uploadLogo('owner@shop-1.test', photoFile('image/jpeg'));
      const firstUrl = (first.body.data as { logoUrl: string }).logoUrl;
      const secondUrl = (second.body.data as { logoUrl: string }).logoUrl;

      expect(secondUrl).not.toBe(firstUrl);
      expect((await testApp.app.request(logoPath(firstUrl))).status).toBe(404);
      expect((await testApp.app.request(logoPath(secondUrl))).status).toBe(200);
      expect([...testApp.photoStorage.files.keys()]).toEqual([
        expect.stringMatching(/^shops\/shop-1\/logo\/[\w-]+\.jpg$/),
      ]);
    });

    it('removes the logo and its file', async () => {
      const uploaded = await uploadLogo('owner@shop-1.test', photoFile('image/png'));
      const removed = await owner('DELETE', '/api/shop/logo');

      expect(removed.body.data).toMatchObject({ logoUrl: null });
      expect(testApp.photoStorage.files.size).toBe(0);
      expect(
        (await testApp.app.request(logoPath((uploaded.body.data as { logoUrl: string }).logoUrl)))
          .status
      ).toBe(404);
    });

    it('accepts only images, and never serves another shop under this one', async () => {
      const pdf = await uploadLogo('owner@shop-1.test', photoFile('application/pdf'));
      const uploaded = await uploadLogo('owner@shop-1.test', photoFile('image/png'));
      const fileName = (uploaded.body.data as { logoUrl: string }).logoUrl.split('/').at(-1) ?? '';

      expect(pdf.status).toBe(415);
      expect((await testApp.app.request(`/api/shop-logos/shop-2/${fileName}`)).status).toBe(404);
    });
  });
});
