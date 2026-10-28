import { photoStorageKey, thumbnailStorageKey, type PhotoUpload } from '../domain/photo.js';
import { MAX_PHOTOS_PER_ORDER, type ServiceOrderPhoto } from '../domain/service-order-photo.js';
import { NotFoundError, PhotoLimitReachedError } from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { ServiceOrderPhotoRepository } from '../repositories/service-order-photos/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { PhotoStorage } from '../storage/index.js';

import { PhotoFiles, type PhotoView } from './photo-files.js';

export type ServiceOrderPhotoView = PhotoView<ServiceOrderPhoto>;

export class ServiceOrderPhotoService {
  private readonly files: PhotoFiles;

  constructor(
    private readonly repository: ServiceOrderPhotoRepository,
    private readonly orders: Pick<ServiceOrderRepository, 'findById'>,
    storage: PhotoStorage
  ) {
    this.files = new PhotoFiles(storage);
  }

  async list(shopId: string, orderId: string): Promise<ServiceOrderPhotoView[]> {
    await this.assertOrderExists(shopId, orderId);
    return this.files.withUrls(await this.repository.listForOrder(shopId, orderId));
  }

  async add(shopId: string, orderId: string, upload: PhotoUpload): Promise<ServiceOrderPhotoView> {
    this.files.assertAcceptable(upload);
    await this.assertOrderExists(shopId, orderId);
    if ((await this.repository.countForOrder(shopId, orderId)) >= MAX_PHOTOS_PER_ORDER) {
      throw new PhotoLimitReachedError(MAX_PHOTOS_PER_ORDER);
    }

    const id = this.files.newId();
    const storageKey = photoStorageKey(shopId, 'orders', orderId, id, upload.contentType);
    const thumbnailKey = upload.thumbnail
      ? thumbnailStorageKey(shopId, 'orders', orderId, id)
      : null;
    return this.files.store(
      storageKey,
      upload,
      () =>
        this.repository.create(shopId, {
          id,
          serviceOrderId: orderId,
          storageKey,
          thumbnailKey,
          contentType: upload.contentType,
          sizeBytes: upload.body.byteLength,
          caption: blankToNull(upload.caption),
          slot: upload.slot ?? null,
          zone: upload.zone ?? null,
          uploadedById: upload.uploadedById,
        }),
      thumbnailKey
    );
  }

  async remove(shopId: string, orderId: string, photoId: string): Promise<void> {
    const photo = await this.repository.delete(shopId, orderId, photoId);
    if (!photo) {
      throw new NotFoundError('ServiceOrderPhoto', photoId);
    }
    await this.files.removeFiles([photo]);
  }

  /** Called before an order is deleted, so its files do not outlive it. */
  async removeAllFor(shopId: string, orderId: string): Promise<void> {
    await this.files.removeFiles(await this.repository.listForOrder(shopId, orderId));
  }

  private async assertOrderExists(shopId: string, orderId: string): Promise<void> {
    if (!(await this.orders.findById(shopId, orderId))) {
      throw new NotFoundError('ServiceOrder', orderId);
    }
  }
}
