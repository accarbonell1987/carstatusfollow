import type { PreviewedPriceChange } from './price-change';

/**
 * Where this device keeps the price change it sent and got no answer to, so that reloading the
 * page does not make a repeat look like a new change. If the browser blocks its storage, the
 * open page still remembers it.
 */
export function createUnsettledPriceChangeStorage(shopId: string) {
  const key = `carstatus.unsettledPriceChange.${shopId}`;
  return {
    get: (): PreviewedPriceChange | null => {
      try {
        return JSON.parse(
          window.localStorage.getItem(key) ?? 'null'
        ) as PreviewedPriceChange | null;
      } catch {
        return null;
      }
    },
    set: (change: PreviewedPriceChange) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(change));
      } catch {
        // Blocked or full: only a reload loses it.
      }
    },
    clear: () => {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Nothing was stored.
      }
    },
  };
}
