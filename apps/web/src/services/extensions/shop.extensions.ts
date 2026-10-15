import type { HttpHelpers } from '@core/core/services';

import type { Shop, ShopContact } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type ShopExtensions = {
  /** The signed-in shop. */
  getShop: () => Promise<Shop>;
  updateContact: (contact: ShopContact) => Promise<Shop>;
};

/** The shop is a single resource, not a collection: every call lives here. */
export function createShopExtensions(http: HttpHelpers, basePath: string): ShopExtensions {
  return {
    getShop: () => http.get<Shop>(basePath),
    updateContact: (contact) => http.put<Shop>(basePath, contact),
  };
}
