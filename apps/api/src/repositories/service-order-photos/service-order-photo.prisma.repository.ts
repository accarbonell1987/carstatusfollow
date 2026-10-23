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
  uploadedById: true,
  createdAt: true,
} as const;

export class ServiceOrderPhotoPrismaRepository implements ServiceOrderPhotoRepository {
  constructor(private readonly database: PrismaClient) {}

  listForOrder(shopId: string, orderId: string): Promise<ServiceOrderPhoto[]> {
    return this.database.serviceOrderPhoto.findMany({
      where: { shopId, serviceOrderId: orderId },
      select: photoFields,
      orderBy: { createdAt: 'asc' },
    });
  }

  countForOrder(shopId: string, orderId: string): Promise<number> {
    return this.database.serviceOrderPhoto.count({ where: { shopId, serviceOrderId: orderId } });
  }

  create(shopId: string, photo: NewServiceOrderPhoto): Promise<ServiceOrderPhoto> {
    return this.database.serviceOrderPhoto.create({
      data: { ...photo, shopId },
      select: photoFields,
    });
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
    return photo;
  }
}
