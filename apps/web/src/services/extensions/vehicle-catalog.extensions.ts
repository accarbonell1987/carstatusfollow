import type { HttpHelpers } from '@core/core/services';

import type { MakeSuggestionQuery, ModelSuggestionQuery } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type VehicleCatalogExtensions = {
  /** Make names: the global catalog plus the shop's own vehicles, at most 50. */
  getMakeSuggestions: (query: MakeSuggestionQuery) => Promise<string[]>;
  /** Model names of a make, the same way. */
  getModelSuggestions: (query: ModelSuggestionQuery) => Promise<string[]>;
};

/** The catalog only answers suggestion queries: every call lives here. */
export function createVehicleCatalogExtensions(
  http: HttpHelpers,
  basePath: string
): VehicleCatalogExtensions {
  return {
    getMakeSuggestions: ({ type, search }) =>
      http.get<string[]>(`${basePath}/makes`, { type, q: search }),
    getModelSuggestions: ({ make, type, search }) =>
      http.get<string[]>(`${basePath}/models`, { make, type, q: search }),
  };
}
