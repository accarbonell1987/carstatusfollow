import type { Photo } from './photo.js';

/**
 * A picture of the vehicle itself, taken when it is registered: what it looks like, its plate,
 * the damage it already had. Every vehicle registered keeps at least one.
 */
export interface VehiclePhoto extends Photo {
  vehicleId: string;
}

export type NewVehiclePhoto = Omit<VehiclePhoto, 'createdAt'>;

/** Every side, the plate, the dashboard and a few details; past this it is a gallery. */
export const MAX_PHOTOS_PER_VEHICLE = 12;

/** The fewest photos a vehicle may have: registering needs one and the last one stays. */
export const MIN_PHOTOS_PER_VEHICLE = 1;
