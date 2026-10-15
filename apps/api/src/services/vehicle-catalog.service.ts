import { CURATED_VEHICLE_CATALOG } from '../domain/vehicle-catalog.data.js';
import {
  MAX_CATALOG_SUGGESTIONS,
  mergeSuggestions,
  toCatalogVehicleType,
  type CatalogImportResult,
  type VehicleCatalogEntry,
} from '../domain/vehicle-catalog.js';
import type { VehicleType } from '../domain/vehicle.js';
import type { VehicleCatalogRepository } from '../repositories/vehicle-catalog/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

export interface SuggestionQuery {
  vehicleType?: VehicleType | undefined;
  search?: string | undefined;
}

/**
 * Make and model suggestions for the vehicle form: the global catalog plus what the shop
 * already typed, so a brand the catalog lacks is suggested after its first vehicle.
 */
export class VehicleCatalogService {
  constructor(
    private readonly catalog: VehicleCatalogRepository,
    private readonly vehicles: VehicleRepository
  ) {}

  async suggestMakes(shopId: string, { vehicleType, search }: SuggestionQuery): Promise<string[]> {
    const limit = MAX_CATALOG_SUGGESTIONS;
    const [catalogNames, shopNames] = await Promise.all([
      this.catalog.findMakes({ vehicleType: toCatalogVehicleType(vehicleType), search, limit }),
      // The shop's own vehicles filter by the exact type: its machinery makes are known.
      this.vehicles.findUsedMakes(shopId, { vehicleType, search, limit }),
    ]);
    return mergeSuggestions(catalogNames, shopNames, { search, limit });
  }

  async suggestModels(
    shopId: string,
    make: string,
    { vehicleType, search }: SuggestionQuery
  ): Promise<string[]> {
    const limit = MAX_CATALOG_SUGGESTIONS;
    const makeName = make.trim();
    const [catalogNames, shopNames] = await Promise.all([
      this.catalog.findModels({
        make: makeName,
        vehicleType: toCatalogVehicleType(vehicleType),
        search,
        limit,
      }),
      this.vehicles.findUsedModels(shopId, { make: makeName, vehicleType, search, limit }),
    ]);
    return mergeSuggestions(catalogNames, shopNames, { search, limit });
  }

  /** Adds the hand-curated Paraguayan list; safe to repeat, it only adds what is missing. */
  importCurated(): Promise<CatalogImportResult> {
    return this.catalog.addEntries(CURATED_VEHICLE_CATALOG);
  }

  /** Adds entries from another source, such as NHTSA vPIC. */
  importEntries(entries: readonly VehicleCatalogEntry[]): Promise<CatalogImportResult> {
    return this.catalog.addEntries(entries);
  }
}
