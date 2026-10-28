import type { HttpHelpers } from '@core/core/services';

import type { PreparedPhoto } from '@/shared';
import type { DamageZone, Photo, PhotoSlot } from '@/types/entities';

/**
 * Sends a multipart form. HttpHelpers.post always sends JSON (the client's default header
 * makes axios turn a FormData into JSON), so uploads go through the raw client.
 */
export type FormPoster = <R>(path: string, form: FormData) => Promise<R>;

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type PhotoMethods = {
  listPhotos: (id: string) => Promise<Photo[]>;
  /**
   * `slot` says which suggested shot an order photo covers and `zone` which part of the
   * vehicle it shows; vehicle photos ignore both.
   */
  uploadPhoto: (
    id: string,
    photo: PreparedPhoto,
    options?: {
      caption?: string | undefined;
      slot?: PhotoSlot | undefined;
      zone?: DamageZone | null | undefined;
    }
  ) => Promise<Photo>;
  removePhoto: (id: string, photoId: string) => Promise<void>;
};

/** The `{id}/photos` calls every resource with photos shares: orders and vehicles. */
export function createPhotoMethods(
  http: HttpHelpers,
  postForm: FormPoster,
  basePath: string
): PhotoMethods {
  return {
    listPhotos: (id) => http.get<Photo[]>(`${basePath}/${id}/photos`),
    uploadPhoto: (id, photo, options) => {
      const form = new FormData();
      form.append('file', photo.photo, 'photo');
      if (photo.thumbnail) {
        form.append('thumbnail', photo.thumbnail, 'thumbnail');
      }
      if (options?.caption) {
        form.append('caption', options.caption);
      }
      if (options?.slot) {
        form.append('slot', options.slot);
      }
      if (options?.zone) {
        form.append('zone', options.zone);
      }
      return postForm<Photo>(`${basePath}/${id}/photos`, form);
    },
    removePhoto: async (id, photoId) => {
      await http.delete(`${basePath}/${id}/photos/${photoId}`);
    },
  };
}
