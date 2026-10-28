import { DAMAGE_ZONES, type DamageZone } from './service-order-intake.js';

/**
 * What every photo has, whatever it documents: an order's job or the vehicle itself. The file
 * lives in object storage under storageKey; the row is what the shop owns.
 */
export interface Photo {
  id: string;
  storageKey: string;
  contentType: string;
  sizeBytes: number;
  caption: string | null;
  /** The small copy grids and lists show; null for photos uploaded before thumbnails. */
  thumbnailKey: string | null;
  uploadedById: string | null;
  /** Only order photos have one: the suggested shot they cover. */
  slot?: PhotoSlot | null | undefined;
  /** Only order photos have one: the part of the vehicle it shows. */
  zone?: DamageZone | null | undefined;
  createdAt: Date;
}

/** The shots a front desk takes when the vehicle comes in; the card shows which are missing. */
export const PHOTO_SLOTS = ['front', 'rear', 'left', 'right', 'dashboard'] as const;

export type PhotoSlot = (typeof PHOTO_SLOTS)[number];

/** Narrows a stored string to a slot; anything else reads as no slot. */
export function toPhotoSlot(value: string | null): PhotoSlot | null {
  return PHOTO_SLOTS.find((slot) => slot === value) ?? null;
}

/** Narrows a stored string to a damage zone; anything else reads as no zone. */
export function toDamageZone(value: string | null): DamageZone | null {
  return DAMAGE_ZONES.find((zone) => zone === value) ?? null;
}

/** A file on its way in, before it has a key or a row. */
export interface PhotoUpload {
  body: Uint8Array;
  contentType: string;
  caption: string | null;
  uploadedById: string;
  /** Which suggested shot an order photo is; vehicle photos ignore it. */
  slot?: PhotoSlot | null | undefined;
  /** Which part of the vehicle an order photo shows; vehicle photos ignore it. */
  zone?: DamageZone | null | undefined;
  /** A small JPEG copy made by the web, which grids and lists show instead of the photo. */
  thumbnail?: Uint8Array | undefined;
}

/** What a shop's phones produce and every browser shows; the web converts the rest to JPEG. */
export const photoExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** The web shrinks photos before sending them; this only stops a file nobody meant to send. */
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/** The folder of a shop's bucket each kind of photo goes to. */
export type PhotoFolder = 'orders' | 'vehicles';

/**
 * Grouped by shop, then by what the photo belongs to, so a shop's files (or one vehicle's)
 * can be found, moved or removed together.
 */
export function photoStorageKey(
  shopId: string,
  folder: PhotoFolder,
  ownerId: string,
  photoId: string,
  contentType: string
): string {
  const extension = photoExtensions[contentType] ?? 'bin';
  return `shops/${shopId}/${folder}/${ownerId}/${photoId}.${extension}`;
}

/** The thumbnail sits next to its photo, so removing a folder removes both. */
export function thumbnailStorageKey(
  shopId: string,
  folder: PhotoFolder,
  ownerId: string,
  photoId: string
): string {
  return photoStorageKey(shopId, folder, ownerId, `${photoId}-thumb`, 'image/jpeg');
}
