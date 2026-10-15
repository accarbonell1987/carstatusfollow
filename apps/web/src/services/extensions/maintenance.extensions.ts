import type { HttpHelpers, PaginatedResponse } from '@core/core/services';

import type {
  MaintenanceDue,
  MaintenanceDueQuery,
  MaintenanceSettings,
  MaintenanceSettingsUpdate,
} from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type MaintenanceExtensions = {
  /** Reminders, most urgent first. */
  listDue: (query: MaintenanceDueQuery) => Promise<PaginatedResponse<MaintenanceDue>>;
  /** Until a later "YYYY-MM-DD"; null brings it back to the call list now. */
  snooze: (id: string, until: string | null) => Promise<MaintenanceDue>;
  dismiss: (id: string) => Promise<void>;
  getSettings: () => Promise<MaintenanceSettings>;
  updateSettings: (settings: MaintenanceSettingsUpdate) => Promise<MaintenanceSettings>;
};

/**
 * Reminders have no CRUD of their own: they are written when orders finish. Every call
 * lives here, like the session's.
 */
export function createMaintenanceExtensions(
  http: HttpHelpers,
  basePath: string
): MaintenanceExtensions {
  return {
    listDue: (query) =>
      http.get<PaginatedResponse<MaintenanceDue>>(`${basePath}/due`, { ...query }),
    snooze: (id, until) => http.post<MaintenanceDue>(`${basePath}/due/${id}/snooze`, { until }),
    dismiss: async (id) => {
      await http.delete(`${basePath}/due/${id}`);
    },
    getSettings: () => http.get<MaintenanceSettings>(`${basePath}/settings`),
    updateSettings: (settings) => http.put<MaintenanceSettings>(`${basePath}/settings`, settings),
  };
}
