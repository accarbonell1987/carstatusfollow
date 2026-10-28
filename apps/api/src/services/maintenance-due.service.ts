import {
  assessDue,
  calendarDateIn,
  compareByUrgency,
  isInView,
  nextDueOf,
  ruleFor,
  type CalendarDate,
  type MaintenanceDue,
  type MaintenanceDueView,
  type MaintenanceSettings,
  type ReminderWindows,
} from '../domain/maintenance.js';
import type { Page } from '../domain/pagination.js';
import { NotFoundError, ValidationError } from '../errors.js';
import type { MaintenanceDueRepository } from '../repositories/maintenance-dues/index.js';
import type { MaintenanceRuleRepository } from '../repositories/maintenance-rules/index.js';
import type { MaintenanceSettingsRepository } from '../repositories/maintenance-settings/index.js';
import type { VehicleRepository } from '../repositories/vehicles/index.js';

export interface MaintenanceDueQuery {
  view: MaintenanceDueView;
  vehicleId?: string | undefined;
  page: number;
  pageSize: number;
}

/** What a finished order tells maintenance: which services were done, when, at what reading. */
export interface FinishedService {
  vehicleId: string;
  finishedAt: Date;
  odometer: number | null;
  serviceTypeIds: readonly string[];
}

interface MaintenanceDueDependencies {
  rules: Pick<MaintenanceRuleRepository, 'listForVehicle'>;
  settings: MaintenanceSettingsRepository;
  vehicles: Pick<VehicleRepository, 'findById'>;
  /** Injected so tests can pin "today". */
  now?: (() => Date) | undefined;
}

/** Reminders of the next service: written when orders finish, assessed against today. */
export class MaintenanceDueService {
  constructor(
    private readonly repository: MaintenanceDueRepository,
    private readonly dependencies: MaintenanceDueDependencies
  ) {}

  async list(
    shopId: string,
    { view, vehicleId, page, pageSize }: MaintenanceDueQuery
  ): Promise<Page<MaintenanceDue>> {
    const settings = await this.settings(shopId);
    const today = this.today(settings);
    const matches = (await this.repository.list(shopId, { vehicleId }))
      .map((record) => assessDue(record, today, settings))
      .filter((due) => isInView(due, view))
      .sort(compareByUrgency);
    return {
      data: matches.slice((page - 1) * pageSize, page * pageSize),
      total: matches.length,
      page,
      pageSize,
    };
  }

  /** The vehicles on the call list: a reminder due or overdue and not postponed. */
  async vehicleIdsNeedingService(shopId: string): Promise<string[]> {
    const settings = await this.settings(shopId);
    const today = this.today(settings);
    const ids = (await this.repository.list(shopId, {}))
      .map((record) => assessDue(record, today, settings))
      .filter((due) => isInView(due, 'attention'))
      .map((due) => due.vehicle.id);
    return [...new Set(ids)];
  }

  async get(shopId: string, id: string): Promise<MaintenanceDue> {
    const record = await this.repository.findById(shopId, id);
    if (!record) {
      throw new NotFoundError('MaintenanceDue', id);
    }
    const settings = await this.settings(shopId);
    return assessDue(record, this.today(settings), settings);
  }

  /**
   * Moves each service's reminder forward from this visit. Services without an active rule,
   * or whose only target is distance on a vehicle with no reading, get no reminder.
   */
  async recordFinishedOrder(shopId: string, service: FinishedService): Promise<void> {
    const serviceTypeIds = [...new Set(service.serviceTypeIds)];
    if (serviceTypeIds.length === 0) {
      return;
    }
    const vehicle = await this.dependencies.vehicles.findById(shopId, service.vehicleId);
    if (!vehicle) {
      throw new NotFoundError('Vehicle', service.vehicleId);
    }
    const settings = await this.settings(shopId);
    const doneOn = calendarDateIn(service.finishedAt, settings.timezone);
    // An unread odometer stays at 0; it says nothing about distance.
    const odometer =
      service.odometer ?? (vehicle.currentOdometer > 0 ? vehicle.currentOdometer : null);
    const rules = await this.dependencies.rules.listForVehicle(shopId, vehicle.id, serviceTypeIds);
    for (const serviceTypeId of serviceTypeIds) {
      const rule = ruleFor(
        rules.filter((candidate) => candidate.serviceType.id === serviceTypeId),
        vehicle
      );
      if (!rule) {
        continue;
      }
      const next = nextDueOf(rule, doneOn, odometer);
      if (next.dueOdometer === null && next.dueDate === null) {
        continue;
      }
      await this.repository.upsert(shopId, {
        vehicleId: vehicle.id,
        serviceTypeId,
        ruleId: rule.id,
        lastDoneAt: service.finishedAt,
        lastDoneOdometer: odometer,
        ...next,
      });
    }
  }

  /** Hides a reminder from the call list until a later day; null brings it back now. */
  async snooze(shopId: string, id: string, until: CalendarDate | null): Promise<MaintenanceDue> {
    if (until !== null && until <= this.today(await this.settings(shopId))) {
      throw new ValidationError('A reminder can only be postponed to a later day');
    }
    if (!(await this.repository.setSnooze(shopId, id, until))) {
      throw new NotFoundError('MaintenanceDue', id);
    }
    return this.get(shopId, id);
  }

  /** For a vehicle that no longer comes, was sold, or had the service done elsewhere. */
  async dismiss(shopId: string, id: string): Promise<void> {
    if (!(await this.repository.delete(shopId, id))) {
      throw new NotFoundError('MaintenanceDue', id);
    }
  }

  async settings(shopId: string): Promise<MaintenanceSettings> {
    const settings = await this.dependencies.settings.get(shopId);
    if (!settings) {
      throw new NotFoundError('Shop', shopId);
    }
    return settings;
  }

  async updateWindows(shopId: string, windows: ReminderWindows): Promise<MaintenanceSettings> {
    const updated = await this.dependencies.settings.updateWindows(shopId, windows);
    if (!updated) {
      throw new NotFoundError('Shop', shopId);
    }
    return updated;
  }

  /** Today on the shop's calendar. */
  async todayFor(shopId: string): Promise<CalendarDate> {
    return this.today(await this.settings(shopId));
  }

  private today({ timezone }: MaintenanceSettings): CalendarDate {
    return calendarDateIn(this.dependencies.now?.() ?? new Date(), timezone);
  }
}
