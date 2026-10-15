import type { HttpHelpers } from '@core/core/services';

import { createPhotoMethods, type FormPoster, type PhotoMethods } from './photo.extensions';

import type { Vehicle, VehicleCreate } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
export type VehicleExtensions = PhotoMethods & {
  /**
   * Registers a vehicle with its photos in one request: the API saves both or neither, so a
   * vehicle never exists without a photo. CRUD `create` is not used for vehicles.
   */
  register: (vehicle: VehicleCreate, photos: Blob[]) => Promise<Vehicle>;
  /** The service history as a PDF to hand to the customer. */
  downloadHistory: (id: string) => Promise<Blob>;
  /** The QR sticker that takes the owner to the customer portal. */
  downloadSticker: (id: string) => Promise<Blob>;
};

/** Fetches a file. HttpHelpers only speak JSON, so files go through the raw client. */
export type FileGetter = (path: string) => Promise<Blob>;

export function createVehicleExtensions(getFile: FileGetter, postForm: FormPoster) {
  return (http: HttpHelpers, basePath: string): VehicleExtensions => ({
    register: (vehicle, photos) => {
      const form = new FormData();
      form.append('vehicle', JSON.stringify(vehicle));
      photos.forEach((photo) => {
        form.append('photos', photo, 'photo');
      });
      return postForm<Vehicle>(basePath, form);
    },
    downloadHistory: (id) => getFile(`${basePath}/${id}/history.pdf`),
    downloadSticker: (id) => getFile(`${basePath}/${id}/portal-sticker.pdf`),
    ...createPhotoMethods(http, postForm, basePath),
  });
}
