import type { MaintenanceSettings, ReminderWindows } from '../../domain/maintenance.js';

import type { MaintenanceSettingsRepository } from './maintenance-settings.repository.js';

/** In-memory implementation for tests: every shop starts with the schema defaults. */
export class MaintenanceSettingsInMemoryRepository implements MaintenanceSettingsRepository {
  private readonly settings = new Map<string, MaintenanceSettings>();

  get(shopId: string): Promise<MaintenanceSettings | null> {
    return Promise.resolve(this.settingsOf(shopId));
  }

  updateWindows(shopId: string, windows: ReminderWindows): Promise<MaintenanceSettings | null> {
    const updated = { ...this.settingsOf(shopId), ...windows };
    this.settings.set(shopId, updated);
    return Promise.resolve(updated);
  }

  private settingsOf(shopId: string): MaintenanceSettings {
    return (
      this.settings.get(shopId) ?? {
        timezone: 'America/Argentina/Buenos_Aires',
        reminderDistanceWindow: 500,
        reminderDaysWindow: 15,
      }
    );
  }
}
