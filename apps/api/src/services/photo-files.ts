import { randomUUID } from 'node:crypto';

import { MAX_PHOTO_BYTES, photoExtensions, type Photo, type PhotoUpload } from '../domain/photo.js';
import { PhotoTooLargeError, PhotoTypeNotAllowedError } from '../errors.js';
import type { PhotoStorage } from '../storage/index.js';

/** A photo with a link the browser can load right now. */
export type PhotoView<T extends Photo = Photo> = T & { url: string };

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
    if (upload.body.byteLength > MAX_PHOTO_BYTES) {
      throw new PhotoTooLargeError(MAX_PHOTO_BYTES);
    }
  }

  newId(): string {
    return randomUUID();
  }

  /** Stores the file first and the row second, removing the file if the row fails. */
  async store<T extends Photo>(
    storageKey: string,
    upload: PhotoUpload,
    record: () => Promise<T>
  ): Promise<PhotoView<T>> {
    await this.storage.put(storageKey, upload.body, upload.contentType);
    try {
      return await this.withUrl(await record());
    } catch (error) {
      await this.storage.remove([storageKey]);
      throw error;
    }
  }

  async withUrl<T extends Photo>(photo: T): Promise<PhotoView<T>> {
    return { ...photo, url: await this.storage.urlFor(photo.storageKey) };
  }

  withUrls<T extends Photo>(photos: T[]): Promise<PhotoView<T>[]> {
    return Promise.all(photos.map((photo) => this.withUrl(photo)));
  }

  /** Removes the files only; the rows are the caller's. */
  removeFiles(photos: Pick<Photo, 'storageKey'>[]): Promise<void> {
    return this.storage.remove(photos.map((photo) => photo.storageKey));
  }
}
