import type { NewVehiclePhoto, VehiclePhoto } from '../../domain/vehicle-photo.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { VehiclePhotoRemoval, VehiclePhotoRepository } from './vehicle-photo.repository.js';

const photoFields = {
  id: true,
  vehicleId: true,
  storageKey: true,
  contentType: true,
  sizeBytes: true,
  caption: true,
  thumbnailKey: true,
  isCover: true,
  uploadedById: true,
  createdAt: true,
} as const;

export class VehiclePhotoPrismaRepository implements VehiclePhotoRepository {
  constructor(private readonly database: PrismaClient) {}

  listForVehicle(shopId: string, vehicleId: string): Promise<VehiclePhoto[]> {
    return this.database.vehiclePhoto.findMany({
      where: { shopId, vehicleId },
      select: photoFields,
      orderBy: { createdAt: 'asc' },
    });
  }

  countForVehicle(shopId: string, vehicleId: string): Promise<number> {
    return this.database.vehiclePhoto.count({ where: { shopId, vehicleId } });
  }

  listForVehicles(shopId: string, vehicleIds: string[]): Promise<VehiclePhoto[]> {
    return this.database.vehiclePhoto.findMany({
      where: { shopId, vehicleId: { in: vehicleIds } },
      select: photoFields,
      orderBy: { createdAt: 'asc' },
    });
  }

  setCover(shopId: string, vehicleId: string, id: string): Promise<boolean> {
    return this.database.$transaction(async (transaction) => {
      const photo = await transaction.vehiclePhoto.findFirst({
        where: { id, shopId, vehicleId },
        select: { id: true },
      });
      if (!photo) {
        return false;
      }
      await transaction.vehiclePhoto.updateMany({
        where: { shopId, vehicleId, isCover: true },
        data: { isCover: false },
      });
      await transaction.vehiclePhoto.update({ where: { id }, data: { isCover: true } });
      return true;
    });
  }

  create(shopId: string, photo: NewVehiclePhoto): Promise<VehiclePhoto> {
    return this.database.vehiclePhoto.create({
      data: { ...photo, shopId },
      select: photoFields,
    });
  }

  deleteKeeping(
    shopId: string,
    vehicleId: string,
    id: string,
    minimum: number
  ): Promise<VehiclePhotoRemoval> {
    return this.database.$transaction(async (transaction) => {
      // Locking the vehicle row makes removals of its photos wait for each other, so two
      // people deleting the last two photos at once cannot leave it with none.
      const vehicles = await transaction.$queryRaw<{ id: string }[]>`
        SELECT id FROM vehicles WHERE id = ${vehicleId} AND shop_id = ${shopId} FOR UPDATE`;
      if (vehicles.length === 0) {
        return { status: 'not_found' };
      }
      const photo = await transaction.vehiclePhoto.findFirst({
        where: { id, shopId, vehicleId },
        select: photoFields,
      });
      if (!photo) {
        return { status: 'not_found' };
      }
      if ((await transaction.vehiclePhoto.count({ where: { shopId, vehicleId } })) <= minimum) {
        return { status: 'last_photo' };
      }
      await transaction.vehiclePhoto.delete({ where: { id } });
      return { status: 'deleted', photo };
    });
  }
}
