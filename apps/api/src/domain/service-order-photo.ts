import type { Photo } from './photo.js';

/** A picture attached to an order: how the vehicle came in, a broken part, the finished job. */
export interface ServiceOrderPhoto extends Photo {
  serviceOrderId: string;
}

export type NewServiceOrderPhoto = Omit<ServiceOrderPhoto, 'createdAt'>;

/** Enough to document a job; more than this is a gallery, not an order. */
export const MAX_PHOTOS_PER_ORDER = 30;
