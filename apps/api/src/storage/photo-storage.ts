/** Where photo files live. The database keeps only the key. */
export interface PhotoStorage {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  /** A link the browser can load directly, valid for a short while. */
  urlFor(key: string): Promise<string>;
  /** Removing a key that is already gone is not an error. */
  remove(keys: string[]): Promise<void>;
}
