import type { HttpHelpers } from '@core/core/services';

import type { PartPriceChangePreview, PartPriceChangeRequest } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type PartExtensions = {
  /** The brands the parts have, once each. */
  listBrands: () => Promise<string[]>;
  /** How many prices a percentage changes, with examples; writes nothing. */
  previewPriceChange: (request: PartPriceChangeRequest) => Promise<PartPriceChangePreview>;
  /** Applies what the preview showed, to every part in it or to none. */
  applyPriceChange: (
    request: PartPriceChangeRequest & { previewToken: string }
  ) => Promise<{ changed: number }>;
};

export function createPartExtensions(http: HttpHelpers, basePath: string): PartExtensions {
  return {
    listBrands: () => http.get<string[]>(`${basePath}/brands`),
    previewPriceChange: (request) =>
      http.post<PartPriceChangePreview>(`${basePath}/price-changes/preview`, request),
    applyPriceChange: (request) =>
      http.post<{ changed: number }>(`${basePath}/price-changes`, request),
  };
}
