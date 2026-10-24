import type { HttpHelpers } from '@core/core/services';

import type { NomenclatorGroup } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type NomenclatorExtensions = {
  /** Every nomenclator group with its states; public, so the portal reads it too. */
  listGroups: () => Promise<NomenclatorGroup[]>;
};

export function createNomenclatorExtensions(
  http: HttpHelpers,
  basePath: string
): NomenclatorExtensions {
  return {
    listGroups: () => http.get<NomenclatorGroup[]>(basePath),
  };
}
