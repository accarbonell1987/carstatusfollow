import type { NewServiceOrderPhoto, ServiceOrderPhoto } from '../../domain/service-order-photo.js';

import type { ServiceOrderPhotoRepository } from './service-order-photo.repository.js';

type StoredPhoto = ServiceOrderPhoto & { shopId: string };

export class ServiceOrderPhotoInMemoryRepository implements ServiceOrderPhotoRepository {
  readonly photos: StoredPhoto[] = [];

  listForOrder(shopId: string, orderId: string): Promise<ServiceOrderPhoto[]> {
    return Promise.resolve(
      this.photos
        .filter((photo) => photo.shopId === shopId && photo.serviceOrderId === orderId)
        .map(toPhoto)
    );
  }

  async countForOrder(shopId: string, orderId: string): Promise<number> {
    return (await this.listForOrder(shopId, orderId)).length;
  }

  create(shopId: string, photo: NewServiceOrderPhoto): Promise<ServiceOrderPhoto> {
    const stored = { ...photo, shopId, createdAt: new Date() };
    this.photos.push(stored);
    return Promise.resolve(toPhoto(stored));
  }

  delete(shopId: string, orderId: string, id: string): Promise<ServiceOrderPhoto | null> {
    const index = this.photos.findIndex(
      (photo) => photo.shopId === shopId && photo.serviceOrderId === orderId && photo.id === id
    );
    const [removed] = index === -1 ? [] : this.photos.splice(index, 1);
    return Promise.resolve(removed ? toPhoto(removed) : null);
  }
}

function toPhoto({ shopId: _shopId, ...photo }: StoredPhoto): ServiceOrderPhoto {
  return photo;
}
