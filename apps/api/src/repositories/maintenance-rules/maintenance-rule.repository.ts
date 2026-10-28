import type { MaintenanceRule, MaintenanceRuleInput } from '../../domain/maintenance.js';
import type { VehicleType } from '../../domain/vehicle.js';

/** Every method takes the shop first: no query exists without it. */
export interface MaintenanceRuleRepository {
  /**
   * The shop-wide rules, without those of single vehicles. A shop has a handful, so they
   * come back whole, by service name.
   */
  list(shopId: string): Promise<MaintenanceRule[]>;
  /** The rules that may govern one vehicle: the shop-wide ones plus its own, if any. */
  listForVehicle(
    shopId: string,
    vehicleId: string,
    serviceTypeIds?: readonly string[]  
  ): Promise<MaintenanceRule[]>;
  findById(shopId: string, id: string): Promise<MaintenanceRule | null>;
  /** Whether another rule already covers this service for this vehicle type (or for all). */
  isScopeTaken(
    shopId: string,
    scope: { serviceTypeId: string; vehicleType: VehicleType | null; vehicleId: string | null },
    exceptId?: string
  ): Promise<boolean>;
  create(shopId: string, input: MaintenanceRuleInput): Promise<MaintenanceRule>;
  update(shopId: string, id: string, input: MaintenanceRuleInput): Promise<MaintenanceRule | null>;
  delete(shopId: string, id: string): Promise<boolean>;
}
