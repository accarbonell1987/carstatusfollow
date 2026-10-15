import {
  planCatalogImport,
  type CatalogImportResult,
  type CatalogMakeQuery,
  type CatalogModelQuery,
  type VehicleCatalogEntry,
} from '../../domain/vehicle-catalog.js';
import type { VehicleType } from '../../domain/vehicle.js';

import type { VehicleCatalogRepository } from './vehicle-catalog.repository.js';

interface StoredMake {
  name: string;
  vehicleTypes: VehicleType[];
  models: { name: string; vehicleType: VehicleType }[];
}

/** In-memory implementation for tests. */
export class VehicleCatalogInMemoryRepository implements VehicleCatalogRepository {
  makes: StoredMake[] = [];

  findMakes({ vehicleType, search, limit }: CatalogMakeQuery): Promise<string[]> {
    const names = this.makes
      .filter((make) => !vehicleType || make.vehicleTypes.includes(vehicleType))
      .map((make) => make.name);
    return Promise.resolve(matching(names, search, limit));
  }

  findModels({ make, vehicleType, search, limit }: CatalogModelQuery): Promise<string[]> {
    const found = this.makes.find((stored) => stored.name.toLowerCase() === make.toLowerCase());
    const names = (found?.models ?? [])
      .filter((model) => !vehicleType || model.vehicleType === vehicleType)
      .map((model) => model.name);
    return Promise.resolve(matching(names, search, limit));
  }

  addEntries(entries: readonly VehicleCatalogEntry[]): Promise<CatalogImportResult> {
    const plan = planCatalogImport(
      this.makes.map((make) => ({
        name: make.name,
        vehicleTypes: make.vehicleTypes,
        modelNames: make.models.map((model) => model.name),
      })),
      entries
    );
    plan.newMakes.forEach((make) => {
      this.makes.push({ ...make, models: [] });
    });
    plan.makeTypeUpdates.forEach(({ name, vehicleTypes }) => {
      const found = this.makes.find((make) => make.name === name);
      if (found) {
        found.vehicleTypes = vehicleTypes;
      }
    });
    plan.newModels.forEach(({ make, name, vehicleType }) => {
      this.makes.find((stored) => stored.name === make)?.models.push({ name, vehicleType });
    });
    return Promise.resolve({
      makesAdded: plan.newMakes.length,
      modelsAdded: plan.newModels.length,
    });
  }
}

/** Contains-search, alphabetical and capped, as the database query does. */
function matching(names: string[], search: string | undefined, limit: number): string[] {
  const needle = search?.toLowerCase();
  return names
    .filter((name) => !needle || name.toLowerCase().includes(needle))
    .sort((first, second) => first.localeCompare(second))
    .slice(0, limit);
}
