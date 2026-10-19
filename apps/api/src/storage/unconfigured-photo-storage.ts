import { PhotoStorageUnavailableError } from '../errors.js';

import type { PhotoStorage } from './photo-storage.js';

/**
 * Stands in when no bucket is configured, so the rest of the API runs and photo calls say
 * plainly why they fail instead of crashing at startup.
 */
export class UnconfiguredPhotoStorage implements PhotoStorage {
  put(): Promise<void> {
    return Promise.reject(new PhotoStorageUnavailableError());
  }

  get(): Promise<null> {
    return Promise.reject(new PhotoStorageUnavailableError());
  }

  urlFor(): Promise<string> {
    return Promise.reject(new PhotoStorageUnavailableError());
  }

  remove(keys: string[]): Promise<void> {
    // Nothing can have been stored without a bucket, so there is nothing to remove.
    return keys.length === 0
      ? Promise.resolve()
      : Promise.reject(new PhotoStorageUnavailableError());
  }
}
