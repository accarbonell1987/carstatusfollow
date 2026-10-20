/** Longest side kept: sharp on a screen and in print, a fraction of a phone camera's size. */
const MAX_SIDE = 2000;
const JPEG_QUALITY = 0.85;

/** A logo is drawn small (a header, the top of an email); this keeps it sharp on any screen. */
const LOGO_MAX_SIDE = 512;

/** A vehicle's picture in a list or a card: sharp at twice the size it is drawn. */
const THUMBNAIL_MAX_SIDE = 480;

/** The size that fits inside maxSide on both axes, keeping proportions and never growing. */
export function fitWithin(
  width: number,
  height: number,
  maxSide: number
): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Draws the image at most maxSide wide or tall; null when the browser cannot decode it. */
async function reencode(file: Blob, maxSide: number, type: string): Promise<Blob | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return null;
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height, maxSide);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    return null;
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, JPEG_QUALITY);
  });
}

/**
 * Re-encodes a photo as a JPEG no larger than MAX_SIDE, so a phone's 8 MB picture uploads
 * as a few hundred KB. Browsers that cannot decode the file (HEIC outside Safari) get the
 * original back, and the API decides whether it accepts it.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const blob = await reencode(file, MAX_SIDE, 'image/jpeg');
  // A small PNG can grow as a JPEG; keep whichever is lighter.
  return blob && blob.size < file.size ? blob : file;
}

/**
 * Re-encodes a logo no larger than LOGO_MAX_SIDE. PNG keeps the transparent background most
 * logos have, and every email client shows it; a JPEG stays a JPEG.
 */
export async function shrinkLogo(file: File): Promise<Blob> {
  const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
  return (await reencode(file, LOGO_MAX_SIDE, type)) ?? file;
}

/** A photo ready to upload, with the small copy lists show when the photo's kind keeps one. */
export interface PreparedPhoto {
  photo: Blob;
  thumbnail: Blob | null;
}

/**
 * Shrinks a photo and, when asked, makes its thumbnail: a JPEG of THUMBNAIL_MAX_SIDE that
 * loads fast in a list of vehicles. No thumbnail when the browser cannot decode the file.
 */
export async function preparePhoto(file: File, hasThumbnail: boolean): Promise<PreparedPhoto> {
  const [photo, thumbnail] = await Promise.all([
    shrinkPhoto(file),
    hasThumbnail ? reencode(file, THUMBNAIL_MAX_SIDE, 'image/jpeg') : Promise.resolve(null),
  ]);
  return { photo, thumbnail };
}
