import type { VehicleType } from './vehicle.js';

/**
 * The make and model suggestions of the vehicle form. They are only suggestions: the form
 * accepts any text, so a vehicle never references the catalog.
 */

/** How many names one suggestion list returns; the form shows a short dropdown, not a page. */
export const MAX_CATALOG_SUGGESTIONS = 50;

/**
 * One make and its models, grouped by the kind of vehicle they are. A key with an empty list
 * says the make builds that kind without naming models (for brands whose lineup we do not
 * know well enough to write down).
 */
export interface VehicleCatalogEntry {
  make: string;
  models: Partial<Record<VehicleType, readonly string[]>>;
}

export interface CatalogMakeQuery {
  /** Only makes that build this kind of vehicle; undefined means any. */
  vehicleType?: VehicleType | undefined;
  /** Part of the name, case-insensitive. */
  search?: string | undefined;
  limit: number;
}

export interface CatalogModelQuery extends CatalogMakeQuery {
  /** The make, matched case-insensitively. */
  make: string;
}

/** What an import added; existing rows are never changed except to add a vehicle type. */
export interface CatalogImportResult {
  makesAdded: number;
  modelsAdded: number;
}

/**
 * The catalog only classifies what the market sells by make: machinery and "other" would
 * match nothing, so for them every make is suggested instead of none.
 */
export function toCatalogVehicleType(type: VehicleType | undefined): VehicleType | undefined {
  return type === 'machinery' || type === 'other' ? undefined : type;
}

/** The kinds of vehicle an entry declares, in its own order. */
export function entryVehicleTypes(entry: VehicleCatalogEntry): VehicleType[] {
  return Object.keys(entry.models) as VehicleType[];
}

/**
 * Joins the catalog's names with what the shop already typed, case-insensitively, keeping the
 * catalog's spelling ("TOYOTA" typed by hand shows as "Toyota"). Names that start with the
 * search come first, then the rest, each alphabetically, so "hi" puts Hilux before Sandero.
 */
export function mergeSuggestions(
  catalogNames: readonly string[],
  shopNames: readonly string[],
  { search, limit }: { search?: string | undefined; limit: number }
): string[] {
  const byKey = new Map<string, string>();
  [...catalogNames, ...shopNames].forEach((name) => {
    const trimmed = name.trim();
    const key = trimmed.toLowerCase();
    if (trimmed !== '' && !byKey.has(key)) {
      byKey.set(key, trimmed);
    }
  });

  const needle = search?.trim().toLowerCase() ?? '';
  const startsWithSearch = (name: string) => name.toLowerCase().startsWith(needle);
  return [...byKey.values()]
    .sort((first, second) => {
      const rank = Number(startsWithSearch(second)) - Number(startsWithSearch(first));
      return rank !== 0 ? rank : first.localeCompare(second, 'es', { sensitivity: 'base' });
    })
    .slice(0, limit);
}

/** A make as stored, with the names of its models. */
export interface StoredCatalogMake {
  name: string;
  vehicleTypes: readonly VehicleType[];
  modelNames: readonly string[];
}

/** What an import must write so the catalog holds the entries. */
export interface CatalogImportPlan {
  newMakes: { name: string; vehicleTypes: VehicleType[] }[];
  /** Existing makes that gain a vehicle type; `vehicleTypes` is the full new list. */
  makeTypeUpdates: { name: string; vehicleTypes: VehicleType[] }[];
  /** `make` is the stored spelling, so it can be looked up by exact name. */
  newModels: { make: string; name: string; vehicleType: VehicleType }[];
}

interface PlannedMake {
  name: string;
  vehicleTypes: VehicleType[];
  modelKeys: Set<string>;
  isNew: boolean;
  hasNewTypes: boolean;
}

/**
 * Decides what an import adds, matching makes and models case-insensitively so "TOYOTA" from
 * vPIC lands on the curated "Toyota" instead of a second make. It only adds: a make never
 * loses a vehicle type, nothing is renamed, and a model already listed under another type of
 * the same make stays where it is. Shared by the Prisma and in-memory repositories so both
 * behave alike.
 */
export function planCatalogImport(
  existing: readonly StoredCatalogMake[],
  entries: readonly VehicleCatalogEntry[]
): CatalogImportPlan {
  const makes = new Map<string, PlannedMake>();
  existing.forEach((make) => {
    makes.set(make.name.toLowerCase(), {
      name: make.name,
      vehicleTypes: [...make.vehicleTypes],
      modelKeys: new Set(make.modelNames.map((name) => name.toLowerCase())),
      isNew: false,
      hasNewTypes: false,
    });
  });

  const newModels: CatalogImportPlan['newModels'] = [];
  entries.forEach((entry) => {
    const makeName = entry.make.trim();
    if (makeName === '') {
      return;
    }
    let make = makes.get(makeName.toLowerCase());
    if (!make) {
      make = {
        name: makeName,
        vehicleTypes: [],
        modelKeys: new Set(),
        isNew: true,
        hasNewTypes: false,
      };
      makes.set(makeName.toLowerCase(), make);
    }
    for (const vehicleType of entryVehicleTypes(entry)) {
      if (!make.vehicleTypes.includes(vehicleType)) {
        make.vehicleTypes.push(vehicleType);
        make.hasNewTypes = true;
      }
      for (const rawName of entry.models[vehicleType] ?? []) {
        const name = rawName.trim();
        if (name !== '' && !make.modelKeys.has(name.toLowerCase())) {
          make.modelKeys.add(name.toLowerCase());
          newModels.push({ make: make.name, name, vehicleType });
        }
      }
    }
  });

  const planned = [...makes.values()];
  return {
    newMakes: planned
      .filter((make) => make.isNew)
      .map(({ name, vehicleTypes }) => ({ name, vehicleTypes })),
    makeTypeUpdates: planned
      .filter((make) => !make.isNew && make.hasNewTypes)
      .map(({ name, vehicleTypes }) => ({ name, vehicleTypes })),
    newModels,
  };
}
