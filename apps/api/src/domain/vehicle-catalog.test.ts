import { describe, expect, it } from 'vitest';

import { CURATED_VEHICLE_CATALOG } from './vehicle-catalog.data.js';
import { mergeSuggestions, planCatalogImport, toCatalogVehicleType } from './vehicle-catalog.js';

describe('mergeSuggestions', () => {
  it("dedupes case-insensitively and keeps the catalog's spelling", () => {
    expect(
      mergeSuggestions(['Toyota', 'Kia'], ['TOYOTA', 'kia ', 'Kenton'], { limit: 10 })
    ).toEqual(['Kenton', 'Kia', 'Toyota']);
  });

  it('puts names that start with the search first, then caps the list', () => {
    const names = mergeSuggestions(['Sandero', 'Hilux', 'Hiace'], ['Chi'], {
      search: 'hi',
      limit: 3,
    });

    expect(names).toEqual(['Hiace', 'Hilux', 'Chi']);
  });
});

describe('toCatalogVehicleType', () => {
  it('drops the types the catalog does not classify', () => {
    expect(toCatalogVehicleType('motorcycle')).toBe('motorcycle');
    expect(toCatalogVehicleType('machinery')).toBeUndefined();
    expect(toCatalogVehicleType('other')).toBeUndefined();
  });
});

describe('planCatalogImport', () => {
  it('adds new makes and models and nothing that is already there, in any case', () => {
    const plan = planCatalogImport(
      [{ name: 'Toyota', vehicleTypes: ['car'], modelNames: ['Hilux'] }],
      [
        { make: 'TOYOTA', models: { car: ['HILUX', 'Corolla'], van: ['Hiace'] } },
        { make: 'Kenton', models: { motorcycle: [] } },
      ]
    );

    expect(plan.newMakes).toEqual([{ name: 'Kenton', vehicleTypes: ['motorcycle'] }]);
    expect(plan.makeTypeUpdates).toEqual([{ name: 'Toyota', vehicleTypes: ['car', 'van'] }]);
    expect(plan.newModels).toEqual([
      { make: 'Toyota', name: 'Corolla', vehicleType: 'car' },
      { make: 'Toyota', name: 'Hiace', vehicleType: 'van' },
    ]);
  });

  it('plans nothing when the catalog already holds the entries', () => {
    const first = planCatalogImport([], CURATED_VEHICLE_CATALOG);
    const stored = first.newMakes.map((make) => ({
      ...make,
      modelNames: first.newModels
        .filter((model) => model.make === make.name)
        .map((model) => model.name),
    }));

    expect(planCatalogImport(stored, CURATED_VEHICLE_CATALOG)).toEqual({
      newMakes: [],
      makeTypeUpdates: [],
      newModels: [],
    });
  });
});

describe('CURATED_VEHICLE_CATALOG', () => {
  it('lists each make once and each model once per make', () => {
    const makes = CURATED_VEHICLE_CATALOG.map((entry) => entry.make.toLowerCase());
    expect(new Set(makes).size).toBe(makes.length);

    CURATED_VEHICLE_CATALOG.forEach((entry) => {
      const models = Object.values(entry.models)
        .flat()
        .map((name) => name.toLowerCase());
      expect(new Set(models).size, entry.make).toBe(models.length);
    });
  });

  it('includes the local motorcycle brands', () => {
    const plan = planCatalogImport([], CURATED_VEHICLE_CATALOG);
    const motorcycleMakes = plan.newMakes
      .filter((make) => make.vehicleTypes.includes('motorcycle'))
      .map((make) => make.name);

    expect(motorcycleMakes).toEqual(expect.arrayContaining(['Kenton', 'Leopard', 'Star', 'Taiga']));
  });
});
