import { randomUUID } from 'node:crypto';

import { MAX_PHOTO_BYTES, photoExtensions, type Photo, type PhotoUpload } from '../domain/photo.js';
import { PhotoTooLargeError, PhotoTypeNotAllowedError } from '../errors.js';
import type { PhotoStorage } from '../storage/index.js';

/** A photo with links the browser can load right now: the photo and its small copy. */
export type PhotoView<T extends Photo = Photo> = T & { url: string; thumbnailUrl: string | null };

/**
 * The file side of every photo: what is accepted, how it is stored and how it is linked.
 * Order and vehicle photos each keep their own rows and limits, and share this.
 */
export class PhotoFiles {
  constructor(private readonly storage: PhotoStorage) {}

  /** Checked before anything is stored, so a bad file never leaves a half-written photo. */
  assertAcceptable(upload: PhotoUpload): void {
    if (!(upload.contentType in photoExtensions)) {
      throw new PhotoTypeNotAllowedError(upload.contentType);
    }
    if (
      upload.body.byteLength > MAX_PHOTO_BYTES ||
      (upload.thumbnail?.byteLength ?? 0) > MAX_PHOTO_BYTES
    ) {
      throw new PhotoTooLargeError(MAX_PHOTO_BYTES);
    }
  }

  newId(): string {
    return randomUUID();
  }

  /**
   * Stores the files first and the row second, removing the files if the row fails. The
   * thumbnail is stored only when a key for it is given and the upload carries one.
   */
  async store<T extends Photo>(
    storageKey: string,
    upload: PhotoUpload,
    record: () => Promise<T>,
    thumbnailKey: string | null = null
  ): Promise<PhotoView<T>> {
    const keys = [storageKey];
    try {
      await this.storage.put(storageKey, upload.body, upload.contentType);
      if (thumbnailKey && upload.thumbnail) {
        keys.push(thumbnailKey);
        await this.storage.put(thumbnailKey, upload.thumbnail, 'image/jpeg');
      }
      return await this.withUrl(await record());
    } catch (error) {
      await this.storage.remove(keys);
      throw error;
    }
  }

  async withUrl<T extends Photo>(photo: T): Promise<PhotoView<T>> {
    const [url, thumbnailUrl] = await Promise.all([
      this.storage.urlFor(photo.storageKey),
      photo.thumbnailKey ? this.storage.urlFor(photo.thumbnailKey) : Promise.resolve(null),
    ]);
    return { ...photo, url, thumbnailUrl };
  }

  withUrls<T extends Photo>(photos: T[]): Promise<PhotoView<T>[]> {
    return Promise.all(photos.map((photo) => this.withUrl(photo)));
  }

  /** A link to any stored file of a photo, such as its thumbnail. */
  urlFor(storageKey: string): Promise<string> {
    return this.storage.urlFor(storageKey);
  }

  /** Removes the files only, thumbnails included; the rows are the caller's. */
  removeFiles(photos: Pick<Photo, 'storageKey' | 'thumbnailKey'>[]): Promise<void> {
    return this.storage.remove(
      photos.flatMap((photo) =>
        photo.thumbnailKey ? [photo.storageKey, photo.thumbnailKey] : [photo.storageKey]
      )
    );
  }
}
