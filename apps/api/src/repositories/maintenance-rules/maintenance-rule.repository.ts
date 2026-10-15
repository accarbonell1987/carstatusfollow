import type { MaintenanceRule, MaintenanceRuleInput } from '../../domain/maintenance.js';
import type { VehicleType } from '../../domain/vehicle.js';

/** Every method takes the shop first: no query exists without it. */
export interface MaintenanceRuleRepository {
  /** A shop has a handful of rules, so they come back whole, by service name. */
  list(shopId: string): Promise<MaintenanceRule[]>;
  listForServiceTypes(
    shopId: string,
    serviceTypeIds: readonly string[]
  ): Promise<MaintenanceRule[]>;
  findById(shopId: string, id: string): Promise<MaintenanceRule | null>;
  /** Whether another rule already covers this service for this vehicle type (or for all). */
  isScopeTaken(
    shopId: string,
    scope: { serviceTypeId: string; vehicleType: VehicleType | null },
    exceptId?: string
  ): Promise<boolean>;
  create(shopId: string, input: MaintenanceRuleInput): Promise<MaintenanceRule>;
  update(shopId: string, id: string, input: MaintenanceRuleInput): Promise<MaintenanceRule | null>;
  delete(shopId: string, id: string): Promise<boolean>;
}
