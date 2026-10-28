import type { HttpHelpers } from '@core/core/services';

import { createPhotoMethods, type FormPoster, type PhotoMethods } from './photo.extensions';

import type { PreparedPhoto } from '@/shared';
import type {
  Vehicle,
  VehicleCreate,
  VehicleAnswer,
  VehicleSummary,
  VehicleTimeline,
  VoiceNote,
} from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
export type VehicleExtensions = PhotoMethods & {
  /**
   * Registers a vehicle with its photos in one request: the API saves both or neither, so a
   * vehicle never exists without a photo. CRUD `create` is not used for vehicles.
   */
  register: (vehicle: VehicleCreate, photos: PreparedPhoto[]) => Promise<Vehicle>;
  /** Makes one of its photos the picture lists and the customer portal show. */
  setCover: (id: string, photoId: string) => Promise<void>;
  /**
   * The cover link of each vehicle asked for that has photos, by vehicle id. Remembered for
   * a while, so moving between screens shows the covers at once and the browser finds the
   * same links in its cache; a vehicle's photo calls forget it.
   */
  covers: (ids: string[]) => Promise<Record<string, string>>;
  /** Every visit, repair and reminder, with totals and the parts used. */
  getTimeline: (id: string) => Promise<VehicleTimeline>;
  /** The assistant's last summary of the history; null if nobody asked yet. */
  getSummary: (id: string) => Promise<VehicleSummary | null>;
  /** Summarizes the history as it is now; Claude is only asked when it changed. */
  summarize: (id: string) => Promise<VehicleSummary>;
  /** The current summary read aloud by the shop's voice provider. */
  getSummaryAudio: (id: string) => Promise<VoiceNote>;
  /** "Preguntale al historial": an answer that cites orders; nothing is kept. */
  ask: (id: string, question: string) => Promise<VehicleAnswer>;
  /** The service history as a PDF to hand to the customer. */
  downloadHistory: (id: string) => Promise<Blob>;
  /** The QR sticker that takes the owner to the customer portal. */
  downloadSticker: (id: string) => Promise<Blob>;
};

/**
 * How long a cover link is reused. The API signs links for at least an hour, so a remembered
 * one never expires on screen.
 */
const COVER_CACHE_MS = 30 * 60 * 1000;

/** Fetches a file. HttpHelpers only speak JSON, so files go through the raw client. */
export type FileGetter = (path: string) => Promise<Blob>;

export function createVehicleExtensions(
  getFile: FileGetter,
  postForm: FormPoster,
  now: () => number = Date.now
) {
  // By vehicle id; null when it has no photos, so it is not asked for again either.
  const coverCache = new Map<string, { url: string | null; at: number }>();
  const forgetCover = (id: string) => {
    coverCache.delete(id);
  };

  return (http: HttpHelpers, basePath: string): VehicleExtensions => {
    const photoMethods = createPhotoMethods(http, postForm, basePath);
    return {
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
        forgetCover(id);
      },
      covers: async (ids) => {
        const startedAt = now();
        const isFresh = (id: string) => {
          const cached = coverCache.get(id);
          return cached !== undefined && startedAt - cached.at < COVER_CACHE_MS;
        };
        const missing = [...new Set(ids)].filter((id) => !isFresh(id));
        if (missing.length > 0) {
          const found = await http.get<Record<string, string>>(
            `/vehicle-covers?ids=${missing.map(encodeURIComponent).join(',')}`
          );
          missing.forEach((id) => {
            coverCache.set(id, { url: found[id] ?? null, at: startedAt });
          });
        }
        return Object.fromEntries(
          ids.flatMap((id) => {
            const url = coverCache.get(id)?.url;
            return url ? [[id, url]] : [];
          })
        );
      },
      getTimeline: (id) => http.get<VehicleTimeline>(`${basePath}/${id}/timeline`),
      getSummary: (id) => http.get<VehicleSummary | null>(`${basePath}/${id}/summary`),
      summarize: (id) => http.post<VehicleSummary>(`${basePath}/${id}/summary`),
      getSummaryAudio: (id) => http.post<VoiceNote>(`${basePath}/${id}/summary/audio`),
      ask: (id, question) => http.post<VehicleAnswer>(`${basePath}/${id}/questions`, { question }),
      downloadHistory: (id) => getFile(`${basePath}/${id}/history.pdf`),
      downloadSticker: (id) => getFile(`${basePath}/${id}/portal-sticker.pdf`),
      ...photoMethods,
      uploadPhoto: async (id, photo, options) => {
        const uploaded = await photoMethods.uploadPhoto(id, photo, options);
        forgetCover(id);
        return uploaded;
      },
      removePhoto: async (id, photoId) => {
        await photoMethods.removePhoto(id, photoId);
        forgetCover(id);
      },
    };
  };
}
