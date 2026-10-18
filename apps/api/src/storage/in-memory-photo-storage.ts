import type { PhotoStorage, StoredFile } from './photo-storage.js';

/** Keeps files in a map; tests read `files` to check what was stored or removed. */
export class InMemoryPhotoStorage implements PhotoStorage {
  readonly files = new Map<string, { body: Uint8Array; contentType: string }>();

  put(key: string, body: Uint8Array, contentType: string): Promise<void> {
    this.files.set(key, { body, contentType });
    return Promise.resolve();
  }

  get(key: string): Promise<StoredFile | null> {
    return Promise.resolve(this.files.get(key) ?? null);
  }

  urlFor(key: string): Promise<string> {
    return Promise.resolve(`https://photos.test/${key}`);
  }

  remove(keys: string[]): Promise<void> {
    keys.forEach((key) => this.files.delete(key));
    return Promise.resolve();
  }
}
