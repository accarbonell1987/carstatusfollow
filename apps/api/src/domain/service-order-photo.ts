import type { Photo, PhotoSlot } from './photo.js';

/** A picture attached to an order: how the vehicle came in, a broken part, the finished job. */
export interface ServiceOrderPhoto extends Photo {
  serviceOrderId: string;
  /** The suggested shot it covers (front, rear...), when it was taken for one. */
  slot: PhotoSlot | null;
}

export type NewServiceOrderPhoto = Omit<ServiceOrderPhoto, 'createdAt'>;

/** Enough to document a job; more than this is a gallery, not an order. */
export const MAX_PHOTOS_PER_ORDER = 30;
