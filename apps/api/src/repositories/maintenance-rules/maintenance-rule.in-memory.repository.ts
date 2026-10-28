import type { MaintenanceRule, MaintenanceRuleInput } from '../../domain/maintenance.js';
import type { VehicleType } from '../../domain/vehicle.js';

import type { MaintenanceRuleRepository } from './maintenance-rule.repository.js';

interface StoredRule extends MaintenanceRuleInput {
  id: string;
  shopId: string;
  createdAt: Date;
  updatedAt: Date;
}

type ServiceTypeName = MaintenanceRule['serviceType'];

/**
 * In-memory implementation for tests. Service names are looked up on every read, the way the
 * database join does, so a renamed service shows its new name.
 */
export class MaintenanceRuleInMemoryRepository implements MaintenanceRuleRepository {
  private rules: StoredRule[] = [];
  private nextId = 1;

  constructor(
    private readonly findServiceType: (
      shopId: string,
      id: string
    ) => Promise<ServiceTypeName | null>
  ) {}

  async list(shopId: string): Promise<MaintenanceRule[]> {
    const rules = await this.withServiceTypes(
      this.rules.filter((rule) => rule.shopId === shopId && rule.vehicleId === null)
    );
    return rules.sort(
      (first, second) =>
        first.serviceType.name.localeCompare(second.serviceType.name) ||
        (first.vehicleType ?? '').localeCompare(second.vehicleType ?? '')
    );
  }

  listForVehicle(
    shopId: string,
    vehicleId: string,
    serviceTypeIds?: readonly string[]  
  ): Promise<MaintenanceRule[]> {
    return this.withServiceTypes(
      this.rules.filter(
        (rule) =>
          rule.shopId === shopId &&
          (rule.vehicleId === null || rule.vehicleId === vehicleId) &&
          (!serviceTypeIds || serviceTypeIds.includes(rule.serviceTypeId))
      )
    );
  }

  async findById(shopId: string, id: string): Promise<MaintenanceRule | null> {
    const found = this.find(shopId, id);
    return found ? ((await this.withServiceTypes([found]))[0] ?? null) : null;
  }

  isScopeTaken(
    shopId: string,
    {
      serviceTypeId,
      vehicleType,
      vehicleId,
    }: { serviceTypeId: string; vehicleType: VehicleType | null; vehicleId: string | null },
    exceptId?: string
  ): Promise<boolean> {
    return Promise.resolve(
      this.rules.some(
        (rule) =>
          rule.shopId === shopId &&
          rule.id !== exceptId &&
          rule.serviceTypeId === serviceTypeId &&
          rule.vehicleType === vehicleType &&
          rule.vehicleId === vehicleId
      )
    );
  }

  async create(shopId: string, input: MaintenanceRuleInput): Promise<MaintenanceRule> {
    const now = new Date();
    const rule: StoredRule = {
      ...input,
      id: `rule-${String(this.nextId++)}`,
      shopId,
      createdAt: now,
      updatedAt: now,
    };
    this.rules.push(rule);
    const [created] = await this.withServiceTypes([rule]);
    if (!created) {
      throw new Error('Test data: the rule needs a service type of the same shop');
    }
    return created;
  }

  update(shopId: string, id: string, input: MaintenanceRuleInput): Promise<MaintenanceRule | null> {
    const found = this.find(shopId, id);
    if (!found) {
      return Promise.resolve(null);
    }
    Object.assign(found, input, { updatedAt: new Date() });
    return this.findById(shopId, id);
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.rules.length;
    this.rules = this.rules.filter((rule) => !(rule.shopId === shopId && rule.id === id));
    return Promise.resolve(this.rules.length < before);
  }

  private find(shopId: string, id: string): StoredRule | undefined {
    return this.rules.find((rule) => rule.shopId === shopId && rule.id === id);
  }

  private async withServiceTypes(rules: StoredRule[]): Promise<MaintenanceRule[]> {
    const resolved = await Promise.all(
      rules.map(async ({ shopId, serviceTypeId, ...rule }) => {
        const serviceType = await this.findServiceType(shopId, serviceTypeId);
        return serviceType ? { ...rule, serviceType } : null;
      })
    );
    return resolved.filter((rule): rule is MaintenanceRule => rule !== null);
  }
}
