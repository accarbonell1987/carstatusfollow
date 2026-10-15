import type {
  CatalogImportResult,
  CatalogMakeQuery,
  CatalogModelQuery,
  VehicleCatalogEntry,
} from '../../domain/vehicle-catalog.js';

/** The global make and model catalog. No shop argument: every shop reads the same list. */
export interface VehicleCatalogRepository {
  /** Make names, alphabetically. */
  findMakes(query: CatalogMakeQuery): Promise<string[]>;
  /** Model names of one make, alphabetically; empty when the make is not in the catalog. */
  findModels(query: CatalogModelQuery): Promise<string[]>;
  /** Adds what is missing (see planCatalogImport); never deletes or renames. */
  addEntries(entries: readonly VehicleCatalogEntry[]): Promise<CatalogImportResult>;
}
