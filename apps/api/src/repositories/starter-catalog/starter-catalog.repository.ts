import type { PartInput, ServiceTypeInput } from '../../domain/catalog.js';
import type { MaintenanceRuleInput } from '../../domain/maintenance.js';
import type { RepairTemplateInput } from '../../domain/repair-template.js';
import type { VehicleType } from '../../domain/vehicle.js';

/** What the shop already has that the starter catalog could duplicate. */
export interface ExistingCatalog {
  serviceTypes: { id: string; name: string }[];
  partNames: string[];
  ruleScopes: { serviceTypeId: string; vehicleType: VehicleType | null }[];
  repairTemplateNames: string[];
}

/** A rule that names its service, because the service may be created in the same load. */
export type StarterRuleInput = Omit<MaintenanceRuleInput, 'serviceTypeId' | 'vehicleId'> & {
  serviceTypeName: string;
};

export interface StarterCatalogAdditions {
  serviceTypes: ServiceTypeInput[];
  parts: PartInput[];
  rules: StarterRuleInput[];
  repairTemplates: RepairTemplateInput[];
}

/** Every method takes the shop first: no query exists without it. */
export interface StarterCatalogRepository {
  findExisting(shopId: string): Promise<ExistingCatalog>;
  /**
   * Writes everything or nothing. Services go first, so each rule's service name resolves
   * (ignoring case) to a service of the shop, old or just created.
   */
  insert(shopId: string, additions: StarterCatalogAdditions): Promise<void>;
}
