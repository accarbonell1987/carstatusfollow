import type {
  CalendarDate,
  MaintenanceDueInput,
  MaintenanceDueRecord,
} from '../../domain/maintenance.js';

import type { MaintenanceDueRepository } from './maintenance-due.repository.js';

interface StoredDue extends MaintenanceDueInput {
  id: string;
  shopId: string;
  snoozedUntil: CalendarDate | null;
}

type Parties = Pick<MaintenanceDueRecord, 'vehicle' | 'customer' | 'serviceType'>;

/**
 * In-memory implementation for tests. Vehicle, customer and service come from the callback on
 * every read, the way the database joins them, so a new odometer reading shows at once.
 */
export class MaintenanceDueInMemoryRepository implements MaintenanceDueRepository {
  dues: StoredDue[] = [];
  private nextId = 1;

  constructor(
    private readonly findParties: (
      shopId: string,
      vehicleId: string,
      serviceTypeId: string
    ) => Promise<Parties | null>
  ) {}

  list(
    shopId: string,
    { vehicleId }: { vehicleId?: string | undefined }
  ): Promise<MaintenanceDueRecord[]> {
    return this.withParties(
      this.dues.filter(
        (due) => due.shopId === shopId && (!vehicleId || due.vehicleId === vehicleId)
      )
    );
  }

  async findById(shopId: string, id: string): Promise<MaintenanceDueRecord | null> {
    const found = this.find(shopId, id);
    return found ? ((await this.withParties([found]))[0] ?? null) : null;
  }

  upsert(shopId: string, input: MaintenanceDueInput): Promise<void> {
    const existing = this.dues.find(
      (due) => due.vehicleId === input.vehicleId && due.serviceTypeId === input.serviceTypeId
    );
    if (existing) {
      Object.assign(existing, input, { snoozedUntil: null });
    } else {
      this.dues.push({ ...input, id: `due-${String(this.nextId++)}`, shopId, snoozedUntil: null });
    }
    return Promise.resolve();
  }

  setSnooze(shopId: string, id: string, until: CalendarDate | null): Promise<boolean> {
    const found = this.find(shopId, id);
    if (found) {
      found.snoozedUntil = until;
    }
    return Promise.resolve(found !== undefined);
  }

  delete(shopId: string, id: string): Promise<boolean> {
    const before = this.dues.length;
    this.dues = this.dues.filter((due) => !(due.shopId === shopId && due.id === id));
    return Promise.resolve(this.dues.length < before);
  }

  private find(shopId: string, id: string): StoredDue | undefined {
    return this.dues.find((due) => due.shopId === shopId && due.id === id);
  }

  private async withParties(dues: StoredDue[]): Promise<MaintenanceDueRecord[]> {
    const resolved = await Promise.all(
      dues.map(async (due): Promise<MaintenanceDueRecord | null> => {
        const parties = await this.findParties(due.shopId, due.vehicleId, due.serviceTypeId);
        return parties
          ? {
              ...parties,
              id: due.id,
              ruleId: due.ruleId,
              lastDoneAt: due.lastDoneAt,
              lastDoneOdometer: due.lastDoneOdometer,
              dueOdometer: due.dueOdometer,
              dueDate: due.dueDate,
              snoozedUntil: due.snoozedUntil,
            }
          : null;
      })
    );
    return resolved.filter((due): due is MaintenanceDueRecord => due !== null);
  }
}
