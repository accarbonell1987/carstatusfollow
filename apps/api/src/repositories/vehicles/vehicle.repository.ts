import type { Page, PageQuery } from '../../domain/pagination.js';
import type { CatalogMakeQuery, CatalogModelQuery } from '../../domain/vehicle-catalog.js';
import type { Vehicle, VehicleInput, VehicleListQuery } from '../../domain/vehicle.js';

/** Every method takes the shop first: no query exists without it. */
export interface VehicleRepository {
  list(shopId: string, query: PageQuery & VehicleListQuery): Promise<Page<Vehicle>>;
  findById(shopId: string, id: string): Promise<Vehicle | null>;
  /** Which identifier another vehicle of the shop already uses, if any. */
  findTakenIdentifier(
    shopId: string,
    identifiers: { plate: string | null; vin: string | null },
    exceptId?: string
  ): Promise<'plate' | 'vin' | null>;
  create(shopId: string, input: VehicleInput): Promise<Vehicle>;
  update(shopId: string, id: string, input: VehicleInput): Promise<Vehicle | null>;
  delete(shopId: string, id: string): Promise<boolean>;
  /** Moves the odometer forward; a lower reading never rolls it back. */
  recordOdometer(shopId: string, id: string, reading: number): Promise<void>;
  /** The makes the shop's vehicles use, as typed: case variants come back separately. */
  findUsedMakes(shopId: string, query: CatalogMakeQuery): Promise<string[]>;
  /** The models the shop's vehicles of a make (any case) use, as typed. */
  findUsedModels(shopId: string, query: CatalogModelQuery): Promise<string[]>;
}
