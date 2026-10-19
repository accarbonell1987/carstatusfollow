import type { HttpHelpers } from '@core/core/services';

import type { FormPoster } from './photo.extensions';

import type { Shop, ShopSettings } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type ShopExtensions = {
  /** The signed-in shop. */
  getShop: () => Promise<Shop>;
  updateSettings: (settings: ShopSettings) => Promise<Shop>;
  /** Replaces the logo shown in the header, the portal and customer emails. */
  uploadLogo: (logo: Blob) => Promise<Shop>;
  removeLogo: () => Promise<Shop>;
};

/** The shop is a single resource, not a collection: every call lives here. */
export function createShopExtensions(postForm: FormPoster) {
  return (http: HttpHelpers, basePath: string): ShopExtensions => ({
    getShop: () => http.get<Shop>(basePath),
    updateSettings: (settings) => http.put<Shop>(basePath, settings),
    uploadLogo: (logo) => {
      const form = new FormData();
      form.append('file', logo, 'logo');
      return postForm<Shop>(`${basePath}/logo`, form);
    },
    removeLogo: () => http.delete<Shop>(`${basePath}/logo`),
  });
}
