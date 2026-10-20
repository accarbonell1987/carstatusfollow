import type { NewVehiclePhoto, VehiclePhoto } from '../../domain/vehicle-photo.js';

import type { VehiclePhotoRemoval, VehiclePhotoRepository } from './vehicle-photo.repository.js';

type StoredPhoto = VehiclePhoto & { shopId: string };

export class VehiclePhotoInMemoryRepository implements VehiclePhotoRepository {
  readonly photos: StoredPhoto[] = [];

  listForVehicle(shopId: string, vehicleId: string): Promise<VehiclePhoto[]> {
    return Promise.resolve(
      this.photos
        .filter((photo) => photo.shopId === shopId && photo.vehicleId === vehicleId)
        .map(toPhoto)
    );
  }

  async countForVehicle(shopId: string, vehicleId: string): Promise<number> {
    return (await this.listForVehicle(shopId, vehicleId)).length;
  }

  listForVehicles(shopId: string, vehicleIds: string[]): Promise<VehiclePhoto[]> {
    return Promise.resolve(
      this.photos
        .filter((photo) => photo.shopId === shopId && vehicleIds.includes(photo.vehicleId))
        .map(toPhoto)
    );
  }

  setCover(shopId: string, vehicleId: string, id: string): Promise<boolean> {
    const owned = this.photos.filter(
      (photo) => photo.shopId === shopId && photo.vehicleId === vehicleId
    );
    if (!owned.some((photo) => photo.id === id)) {
      return Promise.resolve(false);
    }
    owned.forEach((photo) => {
      photo.isCover = photo.id === id;
    });
    return Promise.resolve(true);
  }

  create(shopId: string, photo: NewVehiclePhoto): Promise<VehiclePhoto> {
    const stored = { ...photo, shopId, createdAt: new Date() };
    this.photos.push(stored);
    return Promise.resolve(toPhoto(stored));
  }

  async deleteKeeping(
    shopId: string,
    vehicleId: string,
    id: string,
    minimum: number
  ): Promise<VehiclePhotoRemoval> {
    const index = this.photos.findIndex(
      (photo) => photo.shopId === shopId && photo.vehicleId === vehicleId && photo.id === id
    );
    if (index === -1) {
      return { status: 'not_found' };
    }
    if ((await this.countForVehicle(shopId, vehicleId)) <= minimum) {
      return { status: 'last_photo' };
    }
    const [removed] = this.photos.splice(index, 1);
    return removed ? { status: 'deleted', photo: toPhoto(removed) } : { status: 'not_found' };
  }
}

function toPhoto({ shopId: _shopId, ...photo }: StoredPhoto): VehiclePhoto {
  return photo;
}
