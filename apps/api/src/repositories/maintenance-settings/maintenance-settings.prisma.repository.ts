import type { MaintenanceSettings, ReminderWindows } from '../../domain/maintenance.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { MaintenanceSettingsRepository } from './maintenance-settings.repository.js';

const select = { timezone: true, reminderDistanceWindow: true, reminderDaysWindow: true } as const;

export class MaintenanceSettingsPrismaRepository implements MaintenanceSettingsRepository {
  constructor(private readonly database: PrismaClient) {}

  get(shopId: string): Promise<MaintenanceSettings | null> {
    return this.database.shop.findUnique({ where: { id: shopId }, select });
  }

  async updateWindows(
    shopId: string,
    windows: ReminderWindows
  ): Promise<MaintenanceSettings | null> {
    const { count } = await this.database.shop.updateMany({ where: { id: shopId }, data: windows });
    return count === 0 ? null : this.get(shopId);
  }
}
