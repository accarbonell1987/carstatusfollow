import type { MaintenanceSettings, ReminderWindows } from '../../domain/maintenance.js';

/** The shop's reminder settings, which live on the shop row itself. */
export interface MaintenanceSettingsRepository {
  get(shopId: string): Promise<MaintenanceSettings | null>;
  updateWindows(shopId: string, windows: ReminderWindows): Promise<MaintenanceSettings | null>;
}
