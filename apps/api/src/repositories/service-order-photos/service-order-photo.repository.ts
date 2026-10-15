import type { NewServiceOrderPhoto, ServiceOrderPhoto } from '../../domain/service-order-photo.js';

/** Every method takes the shop first: no query exists without it. */
export interface ServiceOrderPhotoRepository {
  /** Oldest first, the order they were taken in. */
  listForOrder(shopId: string, orderId: string): Promise<ServiceOrderPhoto[]>;
  countForOrder(shopId: string, orderId: string): Promise<number>;
  create(shopId: string, photo: NewServiceOrderPhoto): Promise<ServiceOrderPhoto>;
  /** Returns the removed photo, or null when it is not in this shop and order. */
  delete(shopId: string, orderId: string, id: string): Promise<ServiceOrderPhoto | null>;
}
