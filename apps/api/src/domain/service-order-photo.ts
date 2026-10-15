export interface ServiceOrderPhoto {
  id: string;
  serviceOrderId: string;
  storageKey: string;
  contentType: string;
  sizeBytes: number;
  caption: string | null;
  uploadedById: string | null;
  createdAt: Date;
}

export type NewServiceOrderPhoto = Omit<ServiceOrderPhoto, 'createdAt'>;

/** What a shop's phones produce and every browser shows; the web converts the rest to JPEG. */
export const photoExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** The web shrinks photos before sending them; this only stops a file nobody meant to send. */
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/** Enough to document a job; more than this is a gallery, not an order. */
export const MAX_PHOTOS_PER_ORDER = 30;

/** Grouped by shop and order, so a shop's files can be found, moved or removed together. */
export function photoStorageKey(
  shopId: string,
  orderId: string,
  photoId: string,
  contentType: string
): string {
  const extension = photoExtensions[contentType] ?? 'bin';
  return `shops/${shopId}/orders/${orderId}/${photoId}.${extension}`;
}
