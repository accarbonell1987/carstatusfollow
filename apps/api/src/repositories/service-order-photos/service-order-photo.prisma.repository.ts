import { toPhotoSlot, type PhotoSlot } from '../../domain/photo.js';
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

/** The slot column is a plain string; the domain reads it as one of the known slots. */
function toPhoto<T extends { slot: string | null }>(row: T): T & { slot: PhotoSlot | null } {
  return { ...row, slot: toPhotoSlot(row.slot) };
}
