import type { TokenStorage } from '@core/core/auth';

/**
 * Token storage that survives a page reload, so shop staff stay signed in between visits.
 *
 * Next.js also evaluates this module on the server, where `window` does not exist; there it
 * falls back to an in-memory map that is never read, because every API call runs on the client.
 */
export function createBrowserTokenStorage(): TokenStorage {
  if (typeof window !== 'undefined') {
    return window.localStorage;
  }

  const memory = new Map<string, string>();

  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => {
      memory.set(key, value);
    },
    removeItem: (key) => {
      memory.delete(key);
    },
  };
}
