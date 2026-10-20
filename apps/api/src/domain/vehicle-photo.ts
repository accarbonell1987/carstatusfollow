import type { Photo } from './photo.js';

/**
 * A picture of the vehicle itself, taken when it is registered: what it looks like, its plate,
 * the damage it already had. Every vehicle registered keeps at least one.
 */
export interface VehiclePhoto extends Photo {
  vehicleId: string;
  /** The small copy for lists and cards; null for photos uploaded before thumbnails existed. */
  thumbnailKey: string | null;
  /** Marked by the shop as the photo that stands for the vehicle. */
  isCover: boolean;
}

export type NewVehiclePhoto = Omit<VehiclePhoto, 'createdAt'>;

/** Every side, the plate, the dashboard and a few details; past this it is a gallery. */
export const MAX_PHOTOS_PER_VEHICLE = 12;

/** The fewest photos a vehicle may have: registering needs one and the last one stays. */
export const MIN_PHOTOS_PER_VEHICLE = 1;

/**
 * The photo that stands for the vehicle: the one marked as cover, or else the oldest, which is
 * the one picked first when it was registered. Expects the photos oldest first.
 */
export function coverOf<T extends Pick<VehiclePhoto, 'isCover'>>(photos: T[]): T | null {
  return photos.find((photo) => photo.isCover) ?? photos[0] ?? null;
}
