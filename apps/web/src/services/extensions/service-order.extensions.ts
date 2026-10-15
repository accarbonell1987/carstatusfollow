import type { HttpHelpers } from '@core/core/services';

import { createPhotoMethods, type FormPoster, type PhotoMethods } from './photo.extensions';

import type {
  ServiceOrder,
  ServiceOrderItemCreate,
  ServiceOrderItemUpdate,
  ServiceOrderStatus,
  ServiceOrderUpdate,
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
    ...createPhotoMethods(http, postForm, basePath),
  });
}
