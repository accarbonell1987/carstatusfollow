import type { HttpHelpers } from '@core/core/services';

import { toFeedbackForm } from './feedback.extensions';

import type {
  AppointmentRequest,
  FeedbackInput,
  FeedbackReceipt,
  PortalAppointment,
  PortalAppointments,
  PortalOverview,
  PortalSessionToken,
  PortalVehicleDetail,
  Photo,
  VehicleCodeSummary,
} from '@/types/entities';

/** Requests as the customer signed in on this device; see `portalClient` in lib/services. */
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type PortalClient = {
  get: <R>(path: string) => Promise<R>;
  post: <R>(path: string, body?: unknown) => Promise<R>;
  delete: <R>(path: string) => Promise<R>;
  postForm: <R>(path: string, form: FormData) => Promise<R>;
};

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type PortalExtensions = {
  describeVehicleCode: (code: string) => Promise<VehicleCodeSummary>;
  /** The API answers the same whether or not the email matched. */
  requestLink: (code: string, email: string) => Promise<void>;
  /** `source` is the link's `src`: how the customer got it, for the shop's usage metrics. */
  openSession: (linkToken: string, source?: string) => Promise<PortalSessionToken>;
  signOut: () => Promise<void>;
  getOverview: () => Promise<PortalOverview>;
  getVehicle: (id: string) => Promise<PortalVehicleDetail>;
  listOrderPhotos: (orderId: string) => Promise<Photo[]>;
  /** The vehicle itself, as the shop photographed it when registering it. */
  listVehiclePhotos: (vehicleId: string) => Promise<Photo[]>;
  listAppointments: () => Promise<PortalAppointments>;
  requestAppointment: (request: AppointmentRequest) => Promise<PortalAppointment>;
  cancelAppointment: (id: string) => Promise<PortalAppointment>;
  /** A confirmed visit as an .ics file, with the time the shop has now. */
  downloadAppointmentCalendar: (id: string) => Promise<Blob>;
  /** A comment about CarStatus itself, for the people who build it, not for the shop. */
  sendFeedback: (input: FeedbackInput) => Promise<FeedbackReceipt>;
};

/**
 * The customer portal has no CRUD: every call lives here. They go through `portalClient`
 * because HttpHelpers cannot send the portal session header.
 */
export function createPortalExtensions(client: PortalClient) {
  return (_http: HttpHelpers, basePath: string): PortalExtensions => ({
    describeVehicleCode: (code) =>
      client.get<VehicleCodeSummary>(`${basePath}/vehicle-codes/${encodeURIComponent(code)}`),
    requestLink: async (code, email) => {
      await client.post(`${basePath}/link-requests`, { code, email });
    },
    openSession: (linkToken, source) =>
      client.post<PortalSessionToken>(`${basePath}/sessions`, { token: linkToken, source }),
    signOut: async () => {
      await client.delete(`${basePath}/sessions/current`);
    },
    getOverview: () => client.get<PortalOverview>(`${basePath}/me`),
    getVehicle: (id) => client.get<PortalVehicleDetail>(`${basePath}/vehicles/${id}`),
    listOrderPhotos: (orderId) => client.get<Photo[]>(`${basePath}/orders/${orderId}/photos`),
    listVehiclePhotos: (vehicleId) =>
      client.get<Photo[]>(`${basePath}/vehicles/${vehicleId}/photos`),
    listAppointments: () => client.get<PortalAppointments>(`${basePath}/appointments`),
    requestAppointment: (request) =>
      client.post<PortalAppointment>(`${basePath}/appointments`, request),
    cancelAppointment: (id) =>
      client.post<PortalAppointment>(`${basePath}/appointments/${id}/cancel`),
    // Asked for as text, not as a blob: a blob would hide the code of the API's error.
    downloadAppointmentCalendar: async (id) =>
      new Blob([await client.get<string>(`${basePath}/appointments/${id}/calendar.ics`)], {
        type: 'text/calendar;charset=utf-8',
      }),
    sendFeedback: (input) =>
      client.postForm<FeedbackReceipt>(`${basePath}/feedback`, toFeedbackForm(input)),
  });
}
