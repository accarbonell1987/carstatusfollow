import type { HttpHelpers } from '@core/core/services';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type VehicleExtensions = {
  /** The service history as a PDF to hand to the customer. */
  downloadHistory: (id: string) => Promise<Blob>;
  /** The QR sticker that takes the owner to the customer portal. */
  downloadSticker: (id: string) => Promise<Blob>;
};

/** Fetches a file. HttpHelpers only speak JSON, so files go through the raw client. */
export type FileGetter = (path: string) => Promise<Blob>;

export function createVehicleExtensions(getFile: FileGetter) {
  return (_http: HttpHelpers, basePath: string): VehicleExtensions => ({
    downloadHistory: (id) => getFile(`${basePath}/${id}/history.pdf`),
    downloadSticker: (id) => getFile(`${basePath}/${id}/portal-sticker.pdf`),
  });
}
