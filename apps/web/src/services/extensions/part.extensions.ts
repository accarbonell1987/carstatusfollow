import type { HttpHelpers } from '@core/core/services';

import type {
  PartPriceChangePreview,
  PartPriceChangeRequest,
  PartPriceChangeResult,
} from '@/types/entities';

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
  ) => Promise<PartPriceChangeResult>;
  /** How many prices that change moved, or null if it was not applied. */
  findPriceChange: (previewToken: string) => Promise<{ changed: number | null }>;
};

export function createPartExtensions(http: HttpHelpers, basePath: string): PartExtensions {
  return {
    listBrands: () => http.get<string[]>(`${basePath}/brands`),
    previewPriceChange: (request) =>
      http.post<PartPriceChangePreview>(`${basePath}/price-changes/preview`, request),
    applyPriceChange: (request) =>
      http.post<PartPriceChangeResult>(`${basePath}/price-changes`, request),
    findPriceChange: (previewToken) =>
      http.get<{ changed: number | null }>(`${basePath}/price-changes/${previewToken}`),
  };
}
