import type { HttpHelpers } from '@core/core/services';

import type { StarterCatalogSummary } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type CatalogExtensions = {
  /** What loading the suggested catalog would add, without writing anything. */
  previewStarterCatalog: () => Promise<StarterCatalogSummary>;
  /** Adds only what the shop does not have yet; plans come in switched off. */
  loadStarterCatalog: () => Promise<StarterCatalogSummary>;
};

/** The suggested starter catalog is not a collection: every call lives here. */
export function createCatalogExtensions(http: HttpHelpers, basePath: string): CatalogExtensions {
  return {
    previewStarterCatalog: () => http.get<StarterCatalogSummary>(`${basePath}/starter`),
    loadStarterCatalog: () => http.post<StarterCatalogSummary>(`${basePath}/starter`),
  };
}
