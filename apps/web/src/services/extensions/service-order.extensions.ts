import type { HttpHelpers } from '@core/core/services';

import { createPhotoMethods, type FormPoster, type PhotoMethods } from './photo.extensions';

import type {
  CustomerNotice,
  ServiceOrderIntake,
  ServiceOrderIntakeInput,
  ServiceOrder,
  ServiceOrderItemCreate,
  ServiceOrderItemUpdate,
  ServiceOrderStatus,
  ServiceOrderUpdate,
  VoiceNote,
} from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
export type ServiceOrderExtensions = PhotoMethods & {
  /** The full order with items; the CRUD list only carries summaries. */
  getDetail: (id: string) => Promise<ServiceOrder>;
  updateDetails: (id: string, changes: ServiceOrderUpdate) => Promise<ServiceOrder>;
  changeStatus: (id: string, status: ServiceOrderStatus) => Promise<ServiceOrder>;
  addItem: (id: string, item: ServiceOrderItemCreate) => Promise<ServiceOrder>;
  updateItem: (
    id: string,
    itemId: string,
    changes: ServiceOrderItemUpdate
  ) => Promise<ServiceOrder>;
  removeItem: (id: string, itemId: string) => Promise<ServiceOrder>;
  /** The emails the customer got about the order, newest first. */
  listNotices: (id: string) => Promise<CustomerNotice[]>;
  /** Emails the customer where the order stands now, because they asked. */
  sendNotice: (id: string) => Promise<CustomerNotice>;
  /** What the shop wrote down when the vehicle came in; null while nobody did. */
  getIntake: (id: string) => Promise<ServiceOrderIntake | null>;
  saveIntake: (id: string, intake: ServiceOrderIntakeInput) => Promise<ServiceOrderIntake>;
  /** The voice note the order was received with; null without one or once it expired. */
  getVoiceNote: (id: string) => Promise<VoiceNote | null>;
};

/**
 * Every order call returns the whole order, so the screen redraws totals from one source.
 * Takes the form poster first and returns the factory createService expects.
 */
export function createServiceOrderExtensions(postForm: FormPoster) {
  return (http: HttpHelpers, basePath: string): ServiceOrderExtensions => ({
    getDetail: (id) => http.get<ServiceOrder>(`${basePath}/${id}`),
    updateDetails: (id, changes) => http.put<ServiceOrder>(`${basePath}/${id}`, changes),
    changeStatus: (id, status) => http.post<ServiceOrder>(`${basePath}/${id}/status`, { status }),
    addItem: (id, item) => http.post<ServiceOrder>(`${basePath}/${id}/items`, item),
    updateItem: (id, itemId, changes) =>
      http.put<ServiceOrder>(`${basePath}/${id}/items/${itemId}`, changes),
    removeItem: (id, itemId) => http.delete<ServiceOrder>(`${basePath}/${id}/items/${itemId}`),
    listNotices: (id) => http.get<CustomerNotice[]>(`${basePath}/${id}/notices`),
    sendNotice: (id) => http.post<CustomerNotice>(`${basePath}/${id}/notices`),
    getIntake: (id) => http.get<ServiceOrderIntake | null>(`${basePath}/${id}/intake`),
    saveIntake: (id, intake) => http.put<ServiceOrderIntake>(`${basePath}/${id}/intake`, intake),
    getVoiceNote: (id) => http.get<VoiceNote | null>(`${basePath}/${id}/intake/voice-note`),
    ...createPhotoMethods(http, postForm, basePath),
  });
}
