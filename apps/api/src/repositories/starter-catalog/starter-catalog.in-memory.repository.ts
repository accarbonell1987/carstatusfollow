import type { MaintenanceRuleRepository } from '../maintenance-rules/index.js';
import type { PartRepository } from '../parts/index.js';
import type { RepairTemplateRepository } from '../repair-templates/index.js';
import type { ServiceTypeRepository } from '../service-types/index.js';

import type {
  ExistingCatalog,
  StarterCatalogAdditions,
  StarterCatalogRepository,
} from './starter-catalog.repository.js';

// Large enough to read a whole test shop in one page.
const EVERYTHING = { page: 1, pageSize: 10_000 };

/**
 * In-memory implementation for tests. It writes through the other repositories, so what it
 * loads shows up in the regular lists the routes read. Not atomic: tests do not need it.
 */
export class StarterCatalogInMemoryRepository implements StarterCatalogRepository {
  constructor(
    private readonly repositories: {
      serviceTypes: ServiceTypeRepository;
      parts: PartRepository;
      rules: MaintenanceRuleRepository;
      repairTemplates: RepairTemplateRepository;
    }
  ) {}

  async findExisting(shopId: string): Promise<ExistingCatalog> {
    const [serviceTypes, parts, rules, repairTemplates] = await Promise.all([
      this.repositories.serviceTypes.list(shopId, EVERYTHING),
      this.repositories.parts.list(shopId, EVERYTHING),
      this.repositories.rules.list(shopId),
      this.repositories.repairTemplates.list(shopId, EVERYTHING),
    ]);
    return {
      serviceTypes: serviceTypes.data.map(({ id, name }) => ({ id, name })),
      partNames: parts.data.map((part) => part.name),
      ruleScopes: rules.map((rule) => ({
        serviceTypeId: rule.serviceType.id,
        vehicleType: rule.vehicleType,
      })),
      repairTemplateNames: repairTemplates.data.map((template) => template.name),
    };
  }

  async insert(shopId: string, additions: StarterCatalogAdditions): Promise<void> {
    for (const serviceType of additions.serviceTypes) {
      await this.repositories.serviceTypes.create(shopId, serviceType);
    }
    for (const part of additions.parts) {
      await this.repositories.parts.create(shopId, part);
    }
    for (const template of additions.repairTemplates) {
      await this.repositories.repairTemplates.create(shopId, template);
    }
    const { serviceTypes } = await this.findExisting(shopId);
    for (const { serviceTypeName, ...rule } of additions.rules) {
      const serviceType = serviceTypes.find(
        (candidate) => candidate.name.toLowerCase() === serviceTypeName.toLowerCase()
      );
      if (!serviceType) {
        throw new Error(`Starter catalog rule names an unknown service: ${serviceTypeName}`);
      }
      await this.repositories.rules.create(shopId, {
        ...rule,
        serviceTypeId: serviceType.id,
        vehicleId: null,
      });
    }
  }
}
