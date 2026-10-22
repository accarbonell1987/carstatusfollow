import type { HttpHelpers } from '@core/core/services';

import { createPhotoMethods, type FormPoster, type PhotoMethods } from './photo.extensions';

import type { PreparedPhoto } from '@/shared';
import type { Vehicle, VehicleCreate, VehicleTimeline } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
export type VehicleExtensions = PhotoMethods & {
  /**
   * Registers a vehicle with its photos in one request: the API saves both or neither, so a
   * vehicle never exists without a photo. CRUD `create` is not used for vehicles.
   */
  register: (vehicle: VehicleCreate, photos: PreparedPhoto[]) => Promise<Vehicle>;
  /** Makes one of its photos the picture lists and the customer portal show. */
  setCover: (id: string, photoId: string) => Promise<void>;
  /** The cover link of each vehicle asked for that has photos, by vehicle id. */
  covers: (ids: string[]) => Promise<Record<string, string>>;
  /** Every visit, repair and reminder, with totals and the parts used. */
  getTimeline: (id: string) => Promise<VehicleTimeline>;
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
      // The first photo is the cover; thumbnails follow the photos' order.
      photos.forEach(({ photo }) => {
        form.append('photos', photo, 'photo');
      });
      photos.forEach(({ thumbnail }) => {
        if (thumbnail) {
          form.append('thumbnails', thumbnail, 'thumbnail');
        }
      });
      return postForm<Vehicle>(basePath, form);
    },
    setCover: async (id, photoId) => {
      await http.put(`${basePath}/${id}/photos/${photoId}/cover`, {});
    },
    covers: (ids) =>
      ids.length === 0
        ? Promise.resolve({})
        : http.get<Record<string, string>>(
            `/vehicle-covers?ids=${ids.map(encodeURIComponent).join(',')}`
          ),
    getTimeline: (id) => http.get<VehicleTimeline>(`${basePath}/${id}/timeline`),
    downloadHistory: (id) => getFile(`${basePath}/${id}/history.pdf`),
    downloadSticker: (id) => getFile(`${basePath}/${id}/portal-sticker.pdf`),
    ...createPhotoMethods(http, postForm, basePath),
  });
}
