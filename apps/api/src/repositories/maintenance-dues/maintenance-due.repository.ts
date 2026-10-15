import type {
  CalendarDate,
  MaintenanceDueInput,
  MaintenanceDueRecord,
} from '../../domain/maintenance.js';

/** Every method takes the shop first: no query exists without it. */
export interface MaintenanceDueRepository {
  /**
   * Every reminder of the shop, or of one vehicle. Status depends on today and the odometer,
   * so the service filters and orders them after reading.
   */
  list(shopId: string, query: { vehicleId?: string | undefined }): Promise<MaintenanceDueRecord[]>;
  findById(shopId: string, id: string): Promise<MaintenanceDueRecord | null>;
  /** One reminder per vehicle and service: a newer service replaces it and clears any snooze. */
  upsert(shopId: string, input: MaintenanceDueInput): Promise<void>;
  setSnooze(shopId: string, id: string, until: CalendarDate | null): Promise<boolean>;
  delete(shopId: string, id: string): Promise<boolean>;
}
