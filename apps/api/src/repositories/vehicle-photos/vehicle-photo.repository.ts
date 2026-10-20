import type { NewVehiclePhoto, VehiclePhoto } from '../../domain/vehicle-photo.js';

/** What a removal that keeps the vehicle's last photo can end in. */
export type VehiclePhotoRemoval =
  { status: 'deleted'; photo: VehiclePhoto } | { status: 'not_found' } | { status: 'last_photo' };

/** Every method takes the shop first: no query exists without it. */
export interface VehiclePhotoRepository {
  /** Oldest first, the order they were taken in. */
  listForVehicle(shopId: string, vehicleId: string): Promise<VehiclePhoto[]>;
  countForVehicle(shopId: string, vehicleId: string): Promise<number>;
  /** The photos of several vehicles at once, each vehicle's oldest first. */
  listForVehicles(shopId: string, vehicleIds: string[]): Promise<VehiclePhoto[]>;
  /** Marks the photo as the vehicle's cover and unmarks the rest; false when it is not there. */
  setCover(shopId: string, vehicleId: string, id: string): Promise<boolean>;
  create(shopId: string, photo: NewVehiclePhoto): Promise<VehiclePhoto>;
  /**
   * Removes the photo unless the vehicle would be left with fewer than `minimum`. The count
   * and the delete happen together, so two removals at once cannot both pass the check.
   */
  deleteKeeping(
    shopId: string,
    vehicleId: string,
    id: string,
    minimum: number
  ): Promise<VehiclePhotoRemoval>;
}
