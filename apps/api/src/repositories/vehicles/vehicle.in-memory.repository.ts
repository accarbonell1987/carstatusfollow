import type { Page, PageQuery } from '../../domain/pagination.js';
import type { CatalogMakeQuery, CatalogModelQuery } from '../../domain/vehicle-catalog.js';
import {
  activityOf,
  isInShopStatus,
  NO_ACTIVITY,
  normalizePlate,
  type Vehicle,
  type VehicleInput,
  type VehicleOwner,
  type VehicleListQuery,
  type VehicleVisit,
} from '../../domain/vehicle.js';

import type { VehicleRepository } from './vehicle.repository.js';

interface StoredVehicle extends Vehicle {
  shopId: string;
}

/**
 * In-memory implementation for tests. Owners are looked up through `findOwner` so a vehicle
 * shows its customer's current name, as the database join does.
 */
export class VehicleInMemoryRepository implements VehicleRepository {
  vehicles: StoredVehicle[] = [];
  private nextId = 1;

  constructor(
    private readonly findOwner: (shopId: string, customerId: string) => VehicleOwner | undefined,
    /** Each vehicle's orders, as the orders table would answer. */
    private readonly visitsOf: (shopId: string, vehicleId: string) => VehicleVisit[] = () => []
  ) {}

  list(
    shopId: string,
    {
      page,
      pageSize,
      search,
      customerId,
      type,
      yearMin,
      yearMax,
      odometerMin,
      odometerMax,
      visitedSince,
      idleSince,
      inShop,
      ids,
    }: PageQuery & VehicleListQuery
  ): Promise<Page<Vehicle>> {
    const isWithin = (value: number | null, min?: number, max?: number) =>
      (min === undefined && max === undefined) ||
      (value !== null && value >= (min ?? value) && value <= (max ?? value));
    const needle = search?.toLowerCase();
    const plateNeedle = search ? normalizePlate(search) : undefined;
    const matches = this.vehicles
      .filter((vehicle) => vehicle.shopId === shopId)
      .filter((vehicle) => !customerId || vehicle.customerId === customerId)
      .filter((vehicle) => !type || vehicle.type === type)
      .filter((vehicle) => isWithin(vehicle.year, yearMin, yearMax))
      .filter((vehicle) => isWithin(vehicle.currentOdometer, odometerMin, odometerMax))
      .filter((vehicle) => !ids || ids.includes(vehicle.id))
      .filter(
        (vehicle) =>
          !visitedSince ||
          this.visitsOf(shopId, vehicle.id).some((visit) => visit.openedAt >= visitedSince)
      )
      .filter(
        (vehicle) =>
          !idleSince ||
          !this.visitsOf(shopId, vehicle.id).some(
            (visit) => visit.status !== 'cancelled' && visit.openedAt >= idleSince
          )
      )
      .filter(
        (vehicle) =>
          !inShop || this.visitsOf(shopId, vehicle.id).some((visit) => isInShopStatus(visit.status))
      )
      .map((vehicle) => this.withOwner(vehicle))
      .filter(
        (vehicle) =>
          !needle ||
          (plateNeedle !== undefined && vehicle.plate?.includes(plateNeedle) === true) ||
          [vehicle.vin, vehicle.make, vehicle.model, vehicle.customer.name].some((value) =>
            value?.toLowerCase().includes(needle)
          )
      );
    const data = matches
      .slice((page - 1) * pageSize, page * pageSize)
      .map((vehicle) => this.withActivity(vehicle));
    return Promise.resolve({ data, total: matches.length, page, pageSize });
  }

  findById(shopId: string, id: string): Promise<Vehicle | null> {
    const found = this.find(shopId, id);
    return Promise.resolve(found ? this.withActivity(this.withOwner(found)) : null);
  }

  findTakenIdentifier(
    shopId: string,
    { plate, vin }: { plate: string | null; vin: string | null },
    exceptId?: string
  ): Promise<'plate' | 'vin' | null> {
    const others = this.vehicles.filter(
      (vehicle) => vehicle.shopId === shopId && vehicle.id !== exceptId
    );
    if (plate && others.some((vehicle) => vehicle.plate === plate)) {
      return Promise.resolve('plate');
    }
    if (vin && others.some((vehicle) => vehicle.vin === vin)) {
      return Promise.resolve('vin');
    }
    return Promise.resolve(null);
  }

  create(shopId: string, input: VehicleInput): Promise<Vehicle> {
    const now = new Date();
    const vehicle: StoredVehicle = {
      ...input,
      id: `vehicle-${String(this.nextId++)}`,
      shopId,
      customer: { id: input.customerId, name: '', phone: null },
      activity: NO_ACTIVITY,
      createdAt: now,
      updatedAt: now,
    };
    this.vehicles.push(vehicle);
    return Promise.resolve(toVehicle(this.withOwner(vehicle)));
  }

  update(shopId: string, id: string, input: VehicleInput): Promise<Vehicle | null> {
    const found = this.find(shopId, id);
    if (!found) {
      return Promise.resolve(null);
    }
    Object.assign(found, input, { updatedAt: new Date() });
    return Promise.resolve(this.withActivity(this.withOwner(found)));
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.vehicles.length;
    this.vehicles = this.vehicles.filter(
      (vehicle) => !(vehicle.shopId === shopId && vehicle.id === id)
    );
    return Promise.resolve(this.vehicles.length < before);
  }
  recordOdometer(shopId: string, id: string, reading: number): Promise<void> {
    const found = this.vehicles.find((vehicle) => vehicle.shopId === shopId && vehicle.id === id);
    if (found && found.currentOdometer < reading) {
      found.currentOdometer = reading;
    }
    return Promise.resolve();
  }

  findUsedMakes(
    shopId: string,
    { vehicleType, search, limit }: CatalogMakeQuery
  ): Promise<string[]> {
    const makes = this.vehicles
      .filter((vehicle) => vehicle.shopId === shopId)
      .filter((vehicle) => !vehicleType || vehicle.type === vehicleType)
      .map((vehicle) => vehicle.make);
    return Promise.resolve(distinctMatching(makes, search, limit));
  }

  findUsedModels(
    shopId: string,
    { make, vehicleType, search, limit }: CatalogModelQuery
  ): Promise<string[]> {
    const models = this.vehicles
      .filter((vehicle) => vehicle.shopId === shopId)
      .filter((vehicle) => vehicle.make.toLowerCase() === make.toLowerCase())
      .filter((vehicle) => !vehicleType || vehicle.type === vehicleType)
      .map((vehicle) => vehicle.model);
    return Promise.resolve(distinctMatching(models, search, limit));
  }

  private find(shopId: string, id: string): StoredVehicle | undefined {
    return this.vehicles.find((vehicle) => vehicle.shopId === shopId && vehicle.id === id);
  }

  private withActivity(vehicle: StoredVehicle): Vehicle {
    return toVehicle({
      ...vehicle,
      activity: activityOf(this.visitsOf(vehicle.shopId, vehicle.id)),
    });
  }

  private withOwner(vehicle: StoredVehicle): StoredVehicle {
    const owner = this.findOwner(vehicle.shopId, vehicle.customerId);
    return owner ? { ...vehicle, customer: owner } : vehicle;
  }
}

function toVehicle({ shopId: _shopId, ...vehicle }: StoredVehicle): Vehicle {
  return { ...vehicle };
}

/** Exact-distinct, contains-search, sorted and capped, as the database query does. */
function distinctMatching(values: string[], search: string | undefined, limit: number): string[] {
  const needle = search?.toLowerCase();
  return [...new Set(values)]
    .filter((value) => !needle || value.toLowerCase().includes(needle))
    .sort((first, second) => first.localeCompare(second))
    .slice(0, limit);
}
