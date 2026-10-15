/** Longest side kept: sharp on a screen and in print, a fraction of a phone camera's size. */
const MAX_SIDE = 2000;
const JPEG_QUALITY = 0.85;

/** The size that fits inside maxSide on both axes, keeping proportions and never growing. */
export function fitWithin(
  width: number,
  height: number,
  maxSide: number
): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Re-encodes a photo as a JPEG no larger than MAX_SIDE, so a phone's 8 MB picture uploads
 * as a few hundred KB. Browsers that cannot decode the file (HEIC outside Safari) get the
 * original back, and the API decides whether it accepts it.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file;
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    return file;
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
  });
  // A small PNG can grow as a JPEG; keep whichever is lighter.
  return blob && blob.size < file.size ? blob : file;
}
