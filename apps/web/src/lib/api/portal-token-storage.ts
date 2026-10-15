/** Where this device keeps the customer's portal session. */
export interface PortalTokenStorage {
  get: () => string | null;
  set: (token: string) => void;
  clear: () => void;
}

const STORAGE_KEY = 'carstatus.portalToken';

/**
 * Kept apart from the staff tokens, so a customer's link opened on a shop computer does not
 * touch the staff session. On the server, where `window` does not exist, nothing is stored.
 */
export function createPortalTokenStorage(): PortalTokenStorage {
  if (typeof window === 'undefined') {
    return { get: () => null, set: () => undefined, clear: () => undefined };
  }

  return {
    get: () => window.localStorage.getItem(STORAGE_KEY),
    set: (token) => {
      window.localStorage.setItem(STORAGE_KEY, token);
    },
    clear: () => {
      window.localStorage.removeItem(STORAGE_KEY);
    },
  };
}
