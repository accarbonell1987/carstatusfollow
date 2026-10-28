import {
  nextDueOf,
  ruleFor,
  sharedRuleFor,
  type MaintenanceDueInput,
  type MaintenanceRule,
} from '../domain/maintenance.js';
import {
  buildVehiclePlan,
  type LastDone,
  type VehiclePlan,
} from '../domain/vehicle-maintenance-plan.js';
import type { Vehicle } from '../domain/vehicle.js';
import {
  MaintenanceLastDoneInFutureError,
  MaintenanceNoRuleError,
  MaintenanceOdometerRequiredError,
  MaintenanceRuleNoIntervalError,
  NotFoundError,
} from '../errors.js';
import type { MaintenanceDueRepository } from '../repositories/maintenance-dues/index.js';
import type { MaintenanceRuleRepository } from '../repositories/maintenance-rules/index.js';
import type { ServiceTypeRepository } from '../repositories/service-types/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

import type { MaintenanceDueService } from './maintenance-due.service.js';

/** Every reminder of one vehicle fits in a page this size. */
const VEHICLE_DUES_PAGE = 100;

export interface VehicleServiceInput {
  everyDistance: number | null;
  everyMonths: number | null;
  /** Left out: the reminder stays as it is. null: unknown, so it is due today. */
  lastDone?: LastDone | null | undefined;
}

interface VehicleMaintenancePlanDependencies {
  rules: Pick<MaintenanceRuleRepository, 'listForVehicle' | 'create' | 'update' | 'delete'>;
  dues: Pick<MaintenanceDueRepository, 'upsert' | 'delete'>;
  maintenance: Pick<MaintenanceDueService, 'list' | 'todayFor'>;
  vehicles: Pick<VehicleRepository, 'findById'>;
  serviceTypes: Pick<ServiceTypeRepository, 'findById'>;
}

type PlanVehicle = Pick<Vehicle, 'id' | 'type'>;

/**
 * The maintenance plan of one vehicle. The shop's rules reach every vehicle on their own;
 * here the shop changes how often a service comes back for this vehicle only, says when it
 * was last done, or takes it off. A vehicle's own rule is a `MaintenanceRule` with
 * `vehicleId`, so a finished order renews its reminder like any other.
 */
export class VehicleMaintenancePlanService {
  constructor(private readonly dependencies: VehicleMaintenancePlanDependencies) {}

  async get(shopId: string, vehicleId: string): Promise<VehiclePlan> {
    const vehicle = await this.findVehicle(shopId, vehicleId);
    const [rules, dues] = await Promise.all([
      this.dependencies.rules.listForVehicle(shopId, vehicle.id),
      this.dependencies.maintenance.list(shopId, {
        view: 'all',
        vehicleId: vehicle.id,
        page: 1,
        pageSize: VEHICLE_DUES_PAGE,
      }),
    ]);
    return buildVehiclePlan(vehicle, rules, dues.data);
  }

  /**
   * Puts a service on the vehicle or changes how often it comes back. Intervals equal to the
   * shop's rule need no rule of the vehicle's own, so later changes to the shop's rule reach
   * it too.
   */
  async saveService(
    shopId: string,
    vehicleId: string,
    serviceTypeId: string,
    input: VehicleServiceInput
  ): Promise<VehiclePlan> {
    if (input.everyDistance === null && input.everyMonths === null) {
      throw new MaintenanceRuleNoIntervalError();
    }
    const vehicle = await this.findVehicle(shopId, vehicleId);
    await this.assertServiceType(shopId, serviceTypeId);
    const { own, shared } = await this.rulesFor(shopId, vehicle, serviceTypeId);

    let rule: MaintenanceRule;
    if (shared && sameIntervals(shared, input)) {
      if (own) {
        await this.dependencies.rules.delete(shopId, own.id);
      }
      rule = shared;
    } else {
      const ruleInput = {
        serviceTypeId,
        vehicleType: null,
        vehicleId: vehicle.id,
        everyDistance: input.everyDistance,
        everyMonths: input.everyMonths,
        active: true,
      };
      rule = own
        ? await this.updateRule(shopId, own.id, ruleInput)
        : await this.dependencies.rules.create(shopId, ruleInput);
    }

    if (input.lastDone !== undefined) {
      await this.writeDue(shopId, vehicle, rule, input.lastDone);
    }
    return this.get(shopId, vehicle.id);
  }

  /** Says when the service was last done and schedules the next one from there. */
  async recordLastDone(
    shopId: string,
    vehicleId: string,
    serviceTypeId: string,
    lastDone: LastDone | null
  ): Promise<VehiclePlan> {
    const vehicle = await this.findVehicle(shopId, vehicleId);
    const rules = await this.dependencies.rules.listForVehicle(shopId, vehicle.id, [
      serviceTypeId,
    ]);
    const rule = ruleFor(rules, vehicle);
    if (!rule) {
      throw new MaintenanceNoRuleError();
    }
    await this.writeDue(shopId, vehicle, rule, lastDone);
    return this.get(shopId, vehicle.id);
  }

  /**
   * Takes the service off the vehicle: no reminder now, and none when an order with it
   * finishes, even though the shop has a rule for it.
   */
  async excludeService(
    shopId: string,
    vehicleId: string,
    serviceTypeId: string
  ): Promise<VehiclePlan> {
    const vehicle = await this.findVehicle(shopId, vehicleId);
    const { own, shared } = await this.rulesFor(shopId, vehicle, serviceTypeId);
    if (own) {
      await this.updateRule(shopId, own.id, { ...toInput(own), active: false });
    } else if (shared) {
      // A copy of the shop's intervals, so putting it back can tell it was never changed.
      await this.dependencies.rules.create(shopId, {
        serviceTypeId,
        vehicleType: null,
        vehicleId: vehicle.id,
        everyDistance: shared.everyDistance,
        everyMonths: shared.everyMonths,
        active: false,
      });
    }
    const plan = await this.get(shopId, vehicle.id);
    const due = plan.items.find((item) => item.serviceType.id === serviceTypeId)?.due;
    if (due) {
      await this.dependencies.dues.delete(shopId, due.id);
      return this.get(shopId, vehicle.id);
    }
    return plan;
  }

  /** Puts back a service taken off the vehicle. It has no reminder until told otherwise. */
  async restoreService(
    shopId: string,
    vehicleId: string,
    serviceTypeId: string
  ): Promise<VehiclePlan> {
    const vehicle = await this.findVehicle(shopId, vehicleId);
    const { own, shared } = await this.rulesFor(shopId, vehicle, serviceTypeId);
    if (!own || own.active) {
      throw new NotFoundError('ExcludedService', serviceTypeId);
    }
    if (shared && sameIntervals(shared, own)) {
      await this.dependencies.rules.delete(shopId, own.id);
    } else {
      await this.updateRule(shopId, own.id, { ...toInput(own), active: true });
    }
    return this.get(shopId, vehicle.id);
  }

  private async writeDue(
    shopId: string,
    vehicle: PlanVehicle,
    rule: MaintenanceRule,
    lastDone: LastDone | null
  ): Promise<void> {
    const today = await this.dependencies.maintenance.todayFor(shopId);
    const base = { vehicleId: vehicle.id, serviceTypeId: rule.serviceType.id, ruleId: rule.id };
    let due: MaintenanceDueInput;
    if (lastDone === null) {
      // Unknown: due today, so it lands on the call list and the shop asks the customer.
      due = { ...base, lastDoneAt: null, lastDoneOdometer: null, dueOdometer: null, dueDate: today };
    } else {
      if (lastDone.on > today) {
        throw new MaintenanceLastDoneInFutureError();
      }
      const next = nextDueOf(rule, lastDone.on, lastDone.odometer);
      if (next.dueOdometer === null && next.dueDate === null) {
        throw new MaintenanceOdometerRequiredError();
      }
      due = {
        ...base,
        // Noon UTC stays on the same calendar day in every timezone the shops use.
        lastDoneAt: new Date(`${lastDone.on}T12:00:00.000Z`),
        lastDoneOdometer: lastDone.odometer,
        ...next,
      };
    }
    await this.dependencies.dues.upsert(shopId, due);
  }

  private async rulesFor(
    shopId: string,
    vehicle: PlanVehicle,
    serviceTypeId: string
  ): Promise<{ own: MaintenanceRule | undefined; shared: MaintenanceRule | undefined }> {
    const rules = await this.dependencies.rules.listForVehicle(shopId, vehicle.id, [
      serviceTypeId,
    ]);
    return {
      own: rules.find((rule) => rule.vehicleId === vehicle.id),
      shared: sharedRuleFor(rules, vehicle.type),
    };
  }

  private async updateRule(
    shopId: string,
    id: string,
    input: Parameters<MaintenanceRuleRepository['update']>[2]
  ): Promise<MaintenanceRule> {
    const updated = await this.dependencies.rules.update(shopId, id, input);
    if (!updated) {
      throw new NotFoundError('MaintenanceRule', id);
    }
    return updated;
  }

  private async findVehicle(shopId: string, vehicleId: string): Promise<PlanVehicle> {
    const vehicle = await this.dependencies.vehicles.findById(shopId, vehicleId);
    if (!vehicle) {
      throw new NotFoundError('Vehicle', vehicleId);
    }
    return vehicle;
  }

  private async assertServiceType(shopId: string, serviceTypeId: string): Promise<void> {
    if (!(await this.dependencies.serviceTypes.findById(shopId, serviceTypeId))) {
      throw new NotFoundError('ServiceType', serviceTypeId);
    }
  }
}

function sameIntervals(
  first: Pick<MaintenanceRule, 'everyDistance' | 'everyMonths'>,
  second: Pick<MaintenanceRule, 'everyDistance' | 'everyMonths'>
): boolean {
  return first.everyDistance === second.everyDistance && first.everyMonths === second.everyMonths;
}

function toInput(rule: MaintenanceRule): Parameters<MaintenanceRuleRepository['update']>[2] {
  return {
    serviceTypeId: rule.serviceType.id,
    vehicleType: rule.vehicleType,
    vehicleId: rule.vehicleId,
    everyDistance: rule.everyDistance,
    everyMonths: rule.everyMonths,
    active: rule.active,
  };
}
