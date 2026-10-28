import { toDamageZone, toPhotoSlot, type PhotoSlot } from '../../domain/photo.js';
import type { DamageZone } from '../../domain/service-order-intake.js';
import type { NewServiceOrderPhoto, ServiceOrderPhoto } from '../../domain/service-order-photo.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { ServiceOrderPhotoRepository } from './service-order-photo.repository.js';

const photoFields = {
  id: true,
  serviceOrderId: true,
  storageKey: true,
  contentType: true,
  sizeBytes: true,
  caption: true,
  thumbnailKey: true,
  slot: true,
  zone: true,
  uploadedById: true,
  createdAt: true,
} as const;

export class ServiceOrderPhotoPrismaRepository implements ServiceOrderPhotoRepository {
  constructor(private readonly database: PrismaClient) {}

  async listForOrder(shopId: string, orderId: string): Promise<ServiceOrderPhoto[]> {
    const rows = await this.database.serviceOrderPhoto.findMany({
      where: { shopId, serviceOrderId: orderId },
      select: photoFields,
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toPhoto);
  }

  countForOrder(shopId: string, orderId: string): Promise<number> {
    return this.database.serviceOrderPhoto.count({ where: { shopId, serviceOrderId: orderId } });
  }

  async create(shopId: string, photo: NewServiceOrderPhoto): Promise<ServiceOrderPhoto> {
    const row = await this.database.serviceOrderPhoto.create({
      data: { ...photo, shopId },
      select: photoFields,
    });
    return toPhoto(row);
  }

  async delete(shopId: string, orderId: string, id: string): Promise<ServiceOrderPhoto | null> {
    const photo = await this.database.serviceOrderPhoto.findFirst({
      where: { id, shopId, serviceOrderId: orderId },
      select: photoFields,
    });
    if (!photo) {
      return null;
    }
    await this.database.serviceOrderPhoto.deleteMany({ where: { id, shopId } });
    return toPhoto(photo);
  }
}

/** The slot and zone columns are plain strings; the domain reads them as one of the known values. */
function toPhoto<T extends { slot: string | null; zone: string | null }>(
  row: T
): T & { slot: PhotoSlot | null; zone: DamageZone | null } {
  return { ...row, slot: toPhotoSlot(row.slot), zone: toDamageZone(row.zone) };
}
