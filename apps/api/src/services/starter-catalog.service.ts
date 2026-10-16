import {
  STARTER_MAINTENANCE_RULES,
  STARTER_PART_NAMES,
  STARTER_REPAIR_TEMPLATES,
  STARTER_SERVICE_TYPES,
} from '../domain/default-catalog.js';
import type {
  ExistingCatalog,
  StarterCatalogAdditions,
  StarterCatalogRepository,
} from '../repositories/starter-catalog/index.js';

export interface StarterCatalogCount {
  added: number;
  skipped: number;
}

/** Per kind: what a load adds (or would add) and what it leaves alone because it exists. */
export interface StarterCatalogSummary {
  serviceTypes: StarterCatalogCount;
  parts: StarterCatalogCount;
  rules: StarterCatalogCount;
  repairTemplates: StarterCatalogCount;
}

/**
 * Loads the suggested catalog into a shop without touching what the shop already has:
 * services, parts and repair templates are matched by name ignoring case, and a plan is skipped when the shop
 * already plans that service for that vehicle type (one rule per scope is the rule
 * everywhere else too). Loading twice adds nothing the second time.
 */
export class StarterCatalogService {
  constructor(private readonly repository: StarterCatalogRepository) {}

  async preview(shopId: string): Promise<StarterCatalogSummary> {
    const { summary } = planLoad(await this.repository.findExisting(shopId));
    return summary;
  }

  async apply(shopId: string): Promise<StarterCatalogSummary> {
    const { additions, summary } = planLoad(await this.repository.findExisting(shopId));
    await this.repository.insert(shopId, additions);
    return summary;
  }
}

function planLoad(existing: ExistingCatalog): {
  additions: StarterCatalogAdditions;
  summary: StarterCatalogSummary;
} {
  const serviceTypeIdByName = new Map(
    existing.serviceTypes.map((serviceType) => [toKey(serviceType.name), serviceType.id])
  );
  const partNames = new Set(existing.partNames.map(toKey));
  const repairTemplateNames = new Set(existing.repairTemplateNames.map(toKey));

  const serviceTypes = STARTER_SERVICE_TYPES.filter(
    (serviceType) => !serviceTypeIdByName.has(toKey(serviceType.name))
  );
  const parts = STARTER_PART_NAMES.filter((name) => !partNames.has(toKey(name)));
  const repairTemplates = STARTER_REPAIR_TEMPLATES.filter(
    (template) => !repairTemplateNames.has(toKey(template.name))
  );
  const rules = STARTER_MAINTENANCE_RULES.filter((rule) => {
    // A service the shop does not have yet has no plans either.
    const serviceTypeId = serviceTypeIdByName.get(toKey(rule.serviceTypeName));
    return !existing.ruleScopes.some(
      (scope) => scope.serviceTypeId === serviceTypeId && scope.vehicleType === rule.vehicleType
    );
  });

  return {
    additions: {
      serviceTypes: serviceTypes.map(({ name, description }) => ({
        name,
        description,
        defaultLaborPrice: 0,
      })),
      parts: parts.map((name) => ({ sku: null, name, brand: null, unitPrice: 0 })),
      // Off until the owner turns them on: an active plan reminds every vehicle of its type.
      rules: rules.map((rule) => ({ ...rule, active: false })),
      repairTemplates: [...repairTemplates],
    },
    summary: {
      serviceTypes: count(serviceTypes.length, STARTER_SERVICE_TYPES.length),
      parts: count(parts.length, STARTER_PART_NAMES.length),
      rules: count(rules.length, STARTER_MAINTENANCE_RULES.length),
      repairTemplates: count(repairTemplates.length, STARTER_REPAIR_TEMPLATES.length),
    },
  };
}

function toKey(name: string): string {
  return name.trim().toLowerCase();
}

function count(added: number, total: number): StarterCatalogCount {
  return { added, skipped: total - added };
}
