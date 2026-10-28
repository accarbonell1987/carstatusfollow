import type { MaintenanceRule, MaintenanceRuleInput } from '../domain/maintenance.js';
import {
  MaintenanceRuleNoIntervalError,
  MaintenanceRuleScopeTakenError,
  NotFoundError,
} from '../errors.js';
import type { MaintenanceRuleRepository } from '../repositories/maintenance-rules/index.js';
import type { ServiceTypeRepository } from '../repositories/service-types/index.js';

interface MaintenanceRuleDependencies {
  serviceTypes: Pick<ServiceTypeRepository, 'findById'>;
}

/** The shop's maintenance plans: how often each service comes back. */
export class MaintenanceRuleService {
  constructor(
    private readonly repository: MaintenanceRuleRepository,
    private readonly dependencies: MaintenanceRuleDependencies
  ) {}

  list(shopId: string): Promise<MaintenanceRule[]> {
    return this.repository.list(shopId);
  }

  async get(shopId: string, id: string): Promise<MaintenanceRule> {
    const rule = await this.repository.findById(shopId, id);
    if (!rule) {
      throw new NotFoundError('MaintenanceRule', id);
    }
    return rule;
  }

  async create(shopId: string, input: MaintenanceRuleInput): Promise<MaintenanceRule> {
    await this.assertValid(shopId, input);
    return this.repository.create(shopId, input);
  }

  async update(
    shopId: string,
    id: string,
    changes: Partial<MaintenanceRuleInput>
  ): Promise<MaintenanceRule> {
    const current = await this.get(shopId, id);
    const input: MaintenanceRuleInput = {
      serviceTypeId: current.serviceType.id,
      vehicleType: current.vehicleType,
      vehicleId: current.vehicleId,
      everyDistance: current.everyDistance,
      everyMonths: current.everyMonths,
      active: current.active,
      ...changes,
    };
    await this.assertValid(shopId, input, id);
    const updated = await this.repository.update(shopId, id, input);
    if (!updated) {
      throw new NotFoundError('MaintenanceRule', id);
    }
    return updated;
  }

  async delete(shopId: string, id: string): Promise<void> {
    if (!(await this.repository.delete(shopId, id))) {
      throw new NotFoundError('MaintenanceRule', id);
    }
  }

  private async assertValid(
    shopId: string,
    input: MaintenanceRuleInput,
    exceptId?: string
  ): Promise<void> {
    if (input.everyDistance === null && input.everyMonths === null) {
      throw new MaintenanceRuleNoIntervalError();
    }
    if (!(await this.dependencies.serviceTypes.findById(shopId, input.serviceTypeId))) {
      throw new NotFoundError('ServiceType', input.serviceTypeId);
    }
    if (await this.repository.isScopeTaken(shopId, input, exceptId)) {
      throw new MaintenanceRuleScopeTakenError();
    }
  }
}
