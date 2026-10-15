import { randomUUID } from 'node:crypto';

import {
  MAX_PHOTO_BYTES,
  MAX_PHOTOS_PER_ORDER,
  photoExtensions,
  photoStorageKey,
  type ServiceOrderPhoto,
} from '../domain/service-order-photo.js';
import {
  NotFoundError,
  PhotoLimitReachedError,
  PhotoTooLargeError,
  PhotoTypeNotAllowedError,
} from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { ServiceOrderPhotoRepository } from '../repositories/service-order-photos/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { PhotoStorage } from '../storage/index.js';

export interface PhotoUpload {
  body: Uint8Array;
  contentType: string;
  caption: string | null;
  uploadedById: string;
}

/** A photo with a link the browser can load right now. */
export type ServiceOrderPhotoView = ServiceOrderPhoto & { url: string };

export class ServiceOrderPhotoService {
  constructor(
    private readonly repository: ServiceOrderPhotoRepository,
    private readonly orders: Pick<ServiceOrderRepository, 'findById'>,
    private readonly storage: PhotoStorage
  ) {}

  async list(shopId: string, orderId: string): Promise<ServiceOrderPhotoView[]> {
    await this.assertOrderExists(shopId, orderId);
    const photos = await this.repository.listForOrder(shopId, orderId);
    return Promise.all(photos.map((photo) => this.withUrl(photo)));
  }

  /** Stores the file first and the row second, removing the file if the row fails. */
  async add(shopId: string, orderId: string, upload: PhotoUpload): Promise<ServiceOrderPhotoView> {
    if (!(upload.contentType in photoExtensions)) {
      throw new PhotoTypeNotAllowedError(upload.contentType);
    }
    if (upload.body.byteLength > MAX_PHOTO_BYTES) {
      throw new PhotoTooLargeError(MAX_PHOTO_BYTES);
    }
    await this.assertOrderExists(shopId, orderId);
    if ((await this.repository.countForOrder(shopId, orderId)) >= MAX_PHOTOS_PER_ORDER) {
      throw new PhotoLimitReachedError(MAX_PHOTOS_PER_ORDER);
    }

    const id = randomUUID();
    const storageKey = photoStorageKey(shopId, orderId, id, upload.contentType);
    await this.storage.put(storageKey, upload.body, upload.contentType);
    try {
      const photo = await this.repository.create(shopId, {
        id,
        serviceOrderId: orderId,
        storageKey,
        contentType: upload.contentType,
        sizeBytes: upload.body.byteLength,
        caption: blankToNull(upload.caption),
        uploadedById: upload.uploadedById,
      });
      return await this.withUrl(photo);
    } catch (error) {
      await this.storage.remove([storageKey]);
      throw error;
    }
  }

  async remove(shopId: string, orderId: string, photoId: string): Promise<void> {
    const photo = await this.repository.delete(shopId, orderId, photoId);
    if (!photo) {
      throw new NotFoundError('ServiceOrderPhoto', photoId);
    }
    await this.storage.remove([photo.storageKey]);
  }

  /** Called before an order is deleted, so its files do not outlive it. */
  async removeAllFor(shopId: string, orderId: string): Promise<void> {
    const photos = await this.repository.listForOrder(shopId, orderId);
    await this.storage.remove(photos.map((photo) => photo.storageKey));
  }

  private async withUrl(photo: ServiceOrderPhoto): Promise<ServiceOrderPhotoView> {
    return { ...photo, url: await this.storage.urlFor(photo.storageKey) };
  }

  private async assertOrderExists(shopId: string, orderId: string): Promise<void> {
    if (!(await this.orders.findById(shopId, orderId))) {
      throw new NotFoundError('ServiceOrder', orderId);
    }
  }
}
