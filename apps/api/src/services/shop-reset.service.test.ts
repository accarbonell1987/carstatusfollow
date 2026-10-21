import { describe, expect, it, vi } from 'vitest';

import type { ShopResetCounts } from '../domain/shop-reset.js';
import type { ShopResetRepository } from '../repositories/shop-reset/index.js';
import { InMemoryPhotoStorage } from '../storage/index.js';

import { ShopResetService } from './shop-reset.service.js';

const counts: ShopResetCounts = {
  customers: 2,
  vehicles: 3,
  vehiclePhotos: 3,
  serviceOrders: 4,
  orderPhotos: 1,
  maintenanceDues: 5,
  appointments: 1,
  repairJobs: 1,
  portalLinks: 2,
  portalSessions: 1,
  activityDays: 9,
  usageEvents: 2,
};

function createService() {
  const repository = {
    findByTenant: vi.fn().mockResolvedValue({ id: 'shop-1', name: 'Taller Uno' }),
    reset: vi.fn().mockResolvedValue({
      counts,
      fileKeys: ['shops/shop-1/vehicles/v1/p1.jpg', 'shops/shop-1/orders/o1/p2.jpg'],
    }),
  } satisfies ShopResetRepository;
  const storage = new InMemoryPhotoStorage();
  storage.files.set('shops/shop-1/vehicles/v1/p1.jpg', {
    body: new Uint8Array(),
    contentType: 'image/jpeg',
  });
  storage.files.set('shops/shop-1/orders/o1/p2.jpg', {
    body: new Uint8Array(),
    contentType: 'image/jpeg',
  });
  storage.files.set('shops/shop-1/logo/l.png', {
    body: new Uint8Array(),
    contentType: 'image/png',
  });
  return { service: new ShopResetService(repository, storage), repository, storage };
}

describe('ShopResetService', () => {
  it('empties the shop and removes its photo files, keeping the logo', async () => {
    const { service, repository, storage } = createService();

    const summary = await service.reset('tenant-1', '  taller uno ');

    expect(repository.reset).toHaveBeenCalledWith('shop-1');
    expect(summary).toEqual({ shopId: 'shop-1', shopName: 'Taller Uno', counts });
    expect([...storage.files.keys()]).toEqual(['shops/shop-1/logo/l.png']);
  });

  it('refuses when the confirmation names another shop', async () => {
    const { service, repository } = createService();

    await expect(service.reset('tenant-1', 'Taller Dos')).rejects.toMatchObject({
      code: 'SHOP_RESET_NAME_MISMATCH',
    });
    expect(repository.reset).not.toHaveBeenCalled();
  });

  it('answers not found for a tenant without a shop', async () => {
    const { service, repository } = createService();
    repository.findByTenant.mockResolvedValue(null);

    await expect(service.reset('tenant-9', 'Taller Uno')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
