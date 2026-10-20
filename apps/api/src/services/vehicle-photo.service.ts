import { photoStorageKey, thumbnailStorageKey, type PhotoUpload } from '../domain/photo.js';
import {
  coverOf,
  MAX_PHOTOS_PER_VEHICLE,
  MIN_PHOTOS_PER_VEHICLE,
  type VehiclePhoto,
} from '../domain/vehicle-photo.js';
import {
  LastVehiclePhotoError,
  NotFoundError,
  PhotoLimitReachedError,
  VehiclePhotoRequiredError,
} from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { VehiclePhotoRepository } from '../repositories/vehicle-photos/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';
import type { PhotoStorage } from '../storage/index.js';

import { PhotoFiles, type PhotoView } from './photo-files.js';

export type VehiclePhotoView = PhotoView<VehiclePhoto>;

/** Pictures of the vehicle itself. A vehicle always keeps at least one. */
export class VehiclePhotoService {
  private readonly files: PhotoFiles;

  constructor(
    private readonly repository: VehiclePhotoRepository,
    private readonly vehicles: Pick<VehicleRepository, 'findById'>,
    storage: PhotoStorage
  ) {
    this.files = new PhotoFiles(storage);
  }

  async list(shopId: string, vehicleId: string): Promise<VehiclePhotoView[]> {
    await this.assertVehicleExists(shopId, vehicleId);
    return this.files.withUrls(await this.repository.listForVehicle(shopId, vehicleId));
  }

  async add(shopId: string, vehicleId: string, upload: PhotoUpload): Promise<VehiclePhotoView> {
    this.files.assertAcceptable(upload);
    await this.assertVehicleExists(shopId, vehicleId);
    if ((await this.repository.countForVehicle(shopId, vehicleId)) >= MAX_PHOTOS_PER_VEHICLE) {
      throw new PhotoLimitReachedError(MAX_PHOTOS_PER_VEHICLE);
    }
    return this.store(shopId, vehicleId, upload);
  }

  /**
   * The photos a vehicle is registered with. Checked as a whole before the vehicle exists,
   * so a bad file stops the registration instead of leaving a vehicle half photographed.
   */
  assertRegistrationPhotos(uploads: PhotoUpload[]): void {
    if (uploads.length < MIN_PHOTOS_PER_VEHICLE) {
      throw new VehiclePhotoRequiredError();
    }
    if (uploads.length > MAX_PHOTOS_PER_VEHICLE) {
      throw new PhotoLimitReachedError(MAX_PHOTOS_PER_VEHICLE);
    }
    uploads.forEach((upload) => {
      this.files.assertAcceptable(upload);
    });
  }

  /**
   * Stores already checked photos of a vehicle just created, one after the other. The first
   * one is the cover: the web sends the photo the shop picked in that place.
   */
  async addAll(shopId: string, vehicleId: string, uploads: PhotoUpload[]): Promise<void> {
    for (const [index, upload] of uploads.entries()) {
      await this.store(shopId, vehicleId, upload, index === 0);
    }
  }

  /** The photo shown for the vehicle in lists, cards and the customer portal. */
  async setCover(shopId: string, vehicleId: string, photoId: string): Promise<void> {
    if (!(await this.repository.setCover(shopId, vehicleId, photoId))) {
      throw new NotFoundError('VehiclePhoto', photoId);
    }
  }

  /**
   * A link to the cover of each vehicle that has photos, the thumbnail when there is one.
   * Vehicles without photos are left out.
   */
  async coverUrls(shopId: string, vehicleIds: string[]): Promise<Map<string, string>> {
    const urls = new Map<string, string>();
    if (vehicleIds.length === 0) {
      return urls;
    }
    const photos = await this.repository.listForVehicles(shopId, vehicleIds);
    await Promise.all(
      [...new Set(vehicleIds)].map(async (vehicleId) => {
        const cover = coverOf(photos.filter((photo) => photo.vehicleId === vehicleId));
        if (cover) {
          urls.set(vehicleId, await this.files.urlFor(cover.thumbnailKey ?? cover.storageKey));
        }
      })
    );
    return urls;
  }

  /** Refuses to remove the last photo: a vehicle is never left without one. */
  async remove(shopId: string, vehicleId: string, photoId: string): Promise<void> {
    const removal = await this.repository.deleteKeeping(
      shopId,
      vehicleId,
      photoId,
      MIN_PHOTOS_PER_VEHICLE
    );
    if (removal.status === 'not_found') {
      throw new NotFoundError('VehiclePhoto', photoId);
    }
    if (removal.status === 'last_photo') {
      throw new LastVehiclePhotoError();
    }
    await this.files.removeFiles([removal.photo]);
  }

  /** Called before a vehicle is deleted, so its files do not outlive it. */
  async removeAllFor(shopId: string, vehicleId: string): Promise<void> {
    await this.files.removeFiles(await this.repository.listForVehicle(shopId, vehicleId));
  }

  private store(shopId: string, vehicleId: string, upload: PhotoUpload, isCover = false) {
    const id = this.files.newId();
    const storageKey = photoStorageKey(shopId, 'vehicles', vehicleId, id, upload.contentType);
    const thumbnailKey = upload.thumbnail
      ? thumbnailStorageKey(shopId, 'vehicles', vehicleId, id)
      : null;
    return this.files.store(
      storageKey,
      upload,
      () =>
        this.repository.create(shopId, {
          id,
          vehicleId,
          storageKey,
          thumbnailKey,
          isCover,
          contentType: upload.contentType,
          sizeBytes: upload.body.byteLength,
          caption: blankToNull(upload.caption),
          uploadedById: upload.uploadedById,
        }),
      thumbnailKey
    );
  }

  private async assertVehicleExists(shopId: string, vehicleId: string): Promise<void> {
    if (!(await this.vehicles.findById(shopId, vehicleId))) {
      throw new NotFoundError('Vehicle', vehicleId);
    }
  }
}
