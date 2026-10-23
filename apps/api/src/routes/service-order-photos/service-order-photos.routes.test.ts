import { beforeEach, describe, expect, it } from 'vitest';

import { MAX_PHOTO_BYTES } from '../../domain/photo.js';
import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface PhotoBody {
  id: string;
  contentType: string;
  sizeBytes: number;
  caption: string | null;
  slot: string | null;
  url: string;
  thumbnailUrl: string | null;
}

const photoForm = (
  type = 'image/jpeg',
  bytes = 1024,
  caption?: string,
  slot?: string,
  thumbnail = false
) => {
  const form = new FormData();
  form.append('file', new File([new Uint8Array(bytes)], 'photo', { type }));
  if (caption !== undefined) {
    form.append('caption', caption);
  }
  if (slot !== undefined) {
    form.append('slot', slot);
  }
  if (thumbnail) {
    form.append('thumbnail', new File([new Uint8Array(128)], 'thumbnail', { type: 'image/jpeg' }));
  }
  return form;
};

describe('service order photo routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let orderId: string;

  /** The vehicle has its own photos in the same storage; these tests look at the order's. */
  const orderFiles = () =>
    [...testApp.photoStorage.files.keys()].filter((key) => key.includes('/orders/'));

  const upload = (form = photoForm(), email = 'owner@shop-1.test', id = orderId) =>
    testApp.uploadAs(email, `/api/service-orders/${id}/photos`, form);

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: (customer.body.data as { id: string }).id,
      make: 'Fiat',
      model: 'Cronos',
    });
    const order = await owner('POST', '/api/service-orders', {
      vehicleId: (vehicle.body.data as { id: string }).id,
    });
    orderId = (order.body.data as { id: string }).id;
  });

  it('stores the file under the shop and order and lists it with a link', async () => {
    const { status, body } = await upload(photoForm('image/jpeg', 2048, ' Golpe en la puerta '));
    const list = await owner('GET', `/api/service-orders/${orderId}/photos`);
    const photo = body.data as PhotoBody;
    const [storedKey] = orderFiles();

    expect(status).toBe(201);
    expect(photo).toMatchObject({ contentType: 'image/jpeg', sizeBytes: 2048 });
    expect(photo.caption).toBe('Golpe en la puerta');
    expect(storedKey).toBe(`shops/shop-1/orders/${orderId}/${photo.id}.jpg`);
    expect(photo.url).toBe(`https://photos.test/${storedKey ?? ''}`);
    expect(photo.thumbnailUrl).toBeNull();
    expect(list.body.data).toEqual([photo]);
  });

  it('keeps the thumbnail next to the photo, links it and removes both', async () => {
    const { body } = await upload(photoForm('image/png', 2048, undefined, undefined, true));
    const photo = body.data as PhotoBody;
    const thumbnailKey = `shops/shop-1/orders/${orderId}/${photo.id}-thumb.jpg`;

    expect(orderFiles()).toEqual([`shops/shop-1/orders/${orderId}/${photo.id}.png`, thumbnailKey]);
    expect(photo.thumbnailUrl).toBe(`https://photos.test/${thumbnailKey}`);

    await owner('DELETE', `/api/service-orders/${orderId}/photos/${photo.id}`);
    expect(orderFiles()).toEqual([]);
  });

  describe('slots', () => {
    it('keeps the slot a photo was taken for and lists it', async () => {
      const { status, body } = await upload(photoForm('image/jpeg', 1024, undefined, 'dashboard'));
      const list = await owner('GET', `/api/service-orders/${orderId}/photos`);

      expect(status).toBe(201);
      expect((body.data as PhotoBody).slot).toBe('dashboard');
      expect((list.body.data as PhotoBody[]).map((photo) => photo.slot)).toEqual(['dashboard']);
    });

    it('leaves the slot empty when the photo is not for one', async () => {
      const { body } = await upload();

      expect((body.data as PhotoBody).slot).toBeNull();
    });

    it('accepts every suggested slot and rejects any other', async () => {
      for (const slot of ['front', 'rear', 'left', 'right', 'dashboard']) {
        expect((await upload(photoForm('image/jpeg', 1024, undefined, slot))).status).toBe(201);
      }

      const refused = await upload(photoForm('image/jpeg', 1024, undefined, 'engine'));

      expect(refused.status).toBe(400);
      expect(orderFiles()).toHaveLength(5);
    });
  });

  it('lets the front desk add and remove photos', async () => {
    const { body } = await upload(photoForm(), 'desk@shop-1.test');
    const photoId = (body.data as PhotoBody).id;
    const desk = await testApp.signInAs('desk@shop-1.test');

    const path = `/api/service-orders/${orderId}/photos/${photoId}`;
    expect((await desk('DELETE', path)).status).toBe(200);
    expect(orderFiles()).toEqual([]);
    expect((await desk('DELETE', path)).status).toBe(404);
  });

  it('refuses files that are not photos or are too large', async () => {
    const pdf = await upload(photoForm('application/pdf'));
    const huge = await upload(photoForm('image/png', MAX_PHOTO_BYTES + 1));

    expect(pdf.status).toBe(415);
    expect(pdf.body.error?.code).toBe('PHOTO_TYPE_NOT_ALLOWED');
    expect(huge.status).toBe(413);
    expect(huge.body.error?.code).toBe('PHOTO_TOO_LARGE');
    expect(orderFiles()).toEqual([]);
  });

  it('keeps shops apart', async () => {
    await upload();
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    expect((await otherShop('GET', `/api/service-orders/${orderId}/photos`)).status).toBe(404);
    expect((await upload(photoForm(), 'owner@shop-2.test')).status).toBe(404);
  });

  it('removes the files when the order is deleted', async () => {
    await upload();
    await upload();

    expect((await owner('DELETE', `/api/service-orders/${orderId}`)).status).toBe(200);
    expect(orderFiles()).toEqual([]);
  });
});
