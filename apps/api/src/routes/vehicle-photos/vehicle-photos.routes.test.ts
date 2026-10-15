import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MAX_PHOTO_BYTES } from '../../domain/photo.js';
import { MAX_PHOTOS_PER_VEHICLE } from '../../domain/vehicle-photo.js';
import { createTestApp, photoFile, type ApiCaller } from '../../test-support/create-test-app.js';

interface PhotoBody {
  id: string;
  contentType: string;
  sizeBytes: number;
  caption: string | null;
  url: string;
}

const OWNER = 'owner@shop-1.test';

describe('vehicle photo routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let customerId: string;

  const vehicleFields = () => ({ customerId, make: 'Fiat', model: 'Cronos' });
  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;
  const storedKeys = () => [...testApp.photoStorage.files.keys()];
  const photosOf = async (vehicleId: string) =>
    (await owner('GET', `/api/vehicles/${vehicleId}/photos`)).body.data as PhotoBody[];

  const uploadTo = (vehicleId: string, file = photoFile(), email = OWNER) => {
    const form = new FormData();
    form.append('file', file);
    return testApp.uploadAs(email, `/api/vehicles/${vehicleId}/photos`, form);
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs(OWNER);
    customerId = idOf((await owner('POST', '/api/customers', { name: 'Ana' })).body);
  });

  describe('registering a vehicle', () => {
    it('stores its photos under the shop and vehicle and lists them with links', async () => {
      const { status, body } = await testApp.registerVehicleAs(OWNER, vehicleFields(), [
        photoFile('image/jpeg', 2048),
        photoFile('image/png', 512),
      ]);
      const vehicleId = idOf(body);
      const photos = await photosOf(vehicleId);

      expect(status).toBe(201);
      expect(photos.map((photo) => photo.sizeBytes)).toEqual([2048, 512]);
      expect(storedKeys()).toEqual([
        `shops/shop-1/vehicles/${vehicleId}/${photos[0]?.id ?? ''}.jpg`,
        `shops/shop-1/vehicles/${vehicleId}/${photos[1]?.id ?? ''}.png`,
      ]);
      expect(photos[0]?.url).toBe(`https://photos.test/${storedKeys()[0] ?? ''}`);
    });

    it('refuses a vehicle without photos and creates nothing', async () => {
      const { status, body } = await testApp.registerVehicleAs(OWNER, vehicleFields(), []);

      expect(status).toBe(400);
      expect(body.error?.code).toBe('VEHICLE_PHOTO_REQUIRED');
      expect(testApp.vehicleRepository.vehicles).toHaveLength(0);
    });

    it('checks every file before writing anything', async () => {
      const notAPhoto = await testApp.registerVehicleAs(OWNER, vehicleFields(), [
        photoFile(),
        photoFile('application/pdf'),
      ]);
      const tooLarge = await testApp.registerVehicleAs(OWNER, vehicleFields(), [
        photoFile('image/jpeg', MAX_PHOTO_BYTES + 1),
      ]);
      const tooMany = await testApp.registerVehicleAs(
        OWNER,
        vehicleFields(),
        Array.from({ length: MAX_PHOTOS_PER_VEHICLE + 1 }, () => photoFile())
      );

      expect(notAPhoto.body.error?.code).toBe('PHOTO_TYPE_NOT_ALLOWED');
      expect(tooLarge.body.error?.code).toBe('PHOTO_TOO_LARGE');
      expect(tooMany.status).toBe(409);
      expect(tooMany.body.error?.code).toBe('PHOTO_LIMIT_REACHED');
      expect(testApp.vehicleRepository.vehicles).toHaveLength(0);
      expect(storedKeys()).toEqual([]);
    });

    it('undoes the vehicle and the stored photos when a photo cannot be stored', async () => {
      const put = testApp.photoStorage.put.bind(testApp.photoStorage);
      vi.spyOn(testApp.photoStorage, 'put')
        .mockImplementationOnce(put)
        .mockRejectedValueOnce(new Error('bucket unreachable'));

      const { status } = await testApp.registerVehicleAs(OWNER, vehicleFields(), [
        photoFile(),
        photoFile(),
      ]);

      expect(status).toBe(500);
      expect(testApp.vehicleRepository.vehicles).toHaveLength(0);
      expect(storedKeys()).toEqual([]);
    });

    it('validates the vehicle fields sent next to the photos', async () => {
      const missingModel = await testApp.registerVehicleAs(OWNER, { customerId, make: 'Fiat' });
      const form = new FormData();
      form.append('vehicle', '{not json');
      form.append('photos', photoFile());
      const notJson = await testApp.uploadAs(OWNER, '/api/vehicles', form);

      expect(missingModel.status).toBe(400);
      expect(missingModel.body.error?.code).toBe('VALIDATION_ERROR');
      expect(notJson.body.error?.code).toBe('VALIDATION_ERROR');
      expect(storedKeys()).toEqual([]);
    });

    it('is still for the front desk only', async () => {
      const { status } = await testApp.registerVehicleAs('mechanic@shop-1.test', vehicleFields());

      expect(status).toBe(403);
    });
  });

  describe('a registered vehicle', () => {
    let vehicleId: string;

    beforeEach(async () => {
      vehicleId = idOf((await testApp.registerVehicleAs(OWNER, vehicleFields())).body);
    });

    it('takes more photos, from mechanics too, up to the limit', async () => {
      const added = await uploadTo(vehicleId, photoFile('image/webp'), 'mechanic@shop-1.test');
      for (let count = 2; count < MAX_PHOTOS_PER_VEHICLE; count += 1) {
        await uploadTo(vehicleId);
      }
      const overLimit = await uploadTo(vehicleId);

      expect(added.status).toBe(201);
      expect(added.body.data).toMatchObject({ contentType: 'image/webp' });
      expect(overLimit.body.error?.code).toBe('PHOTO_LIMIT_REACHED');
      expect(await photosOf(vehicleId)).toHaveLength(MAX_PHOTOS_PER_VEHICLE);
    });

    it('lets the front desk remove a photo but never the last one', async () => {
      const [first] = await photosOf(vehicleId);
      const second = idOf((await uploadTo(vehicleId)).body);
      const mechanic = await testApp.signInAs('mechanic@shop-1.test');
      const desk = await testApp.signInAs('desk@shop-1.test');
      const pathOf = (photoId: string) => `/api/vehicles/${vehicleId}/photos/${photoId}`;

      expect((await mechanic('DELETE', pathOf(second))).status).toBe(403);
      expect((await desk('DELETE', pathOf(second))).status).toBe(200);
      expect((await desk('DELETE', pathOf(second))).status).toBe(404);

      const last = await desk('DELETE', pathOf(first?.id ?? ''));
      expect(last.status).toBe(409);
      expect(last.body.error?.code).toBe('LAST_VEHICLE_PHOTO');
      expect(await photosOf(vehicleId)).toHaveLength(1);
      expect(storedKeys()).toHaveLength(1);
    });

    it('keeps shops apart', async () => {
      const otherShop = await testApp.signInAs('owner@shop-2.test');
      const [photo] = await photosOf(vehicleId);

      expect((await otherShop('GET', `/api/vehicles/${vehicleId}/photos`)).status).toBe(404);
      expect((await uploadTo(vehicleId, photoFile(), 'owner@shop-2.test')).status).toBe(404);
      expect(
        (await otherShop('DELETE', `/api/vehicles/${vehicleId}/photos/${photo?.id ?? ''}`)).status
      ).toBe(404);
    });

    it('removes the files when the vehicle is deleted', async () => {
      await uploadTo(vehicleId);

      expect((await owner('DELETE', `/api/vehicles/${vehicleId}`)).status).toBe(200);
      expect(storedKeys()).toEqual([]);
    });
  });
});
