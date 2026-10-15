import type { HttpHelpers, PaginatedResponse } from '@core/core/services';

import type { Appointment, AppointmentConfirmation, AppointmentQuery } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type AppointmentExtensions = {
  listByView: (query: AppointmentQuery) => Promise<PaginatedResponse<Appointment>>;
  /** Confirms a request at an exact time, or moves a confirmed visit. */
  confirm: (id: string, confirmation: AppointmentConfirmation) => Promise<Appointment>;
  /** Declines a request, or calls off a confirmed visit. */
  decline: (id: string, message: string | null) => Promise<Appointment>;
};

/** Customers create appointments from the portal; the shop only lists and answers them. */
export function createAppointmentExtensions(
  http: HttpHelpers,
  basePath: string
): AppointmentExtensions {
  return {
    listByView: (query) => http.get<PaginatedResponse<Appointment>>(basePath, { ...query }),
    confirm: (id, confirmation) =>
      http.post<Appointment>(`${basePath}/${id}/confirm`, confirmation),
    decline: (id, message) => http.post<Appointment>(`${basePath}/${id}/decline`, { message }),
  };
}
