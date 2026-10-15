import type { HttpHelpers } from '@core/core/services';

import type {
  ServiceOrder,
  ServiceOrderItemCreate,
  ServiceOrderItemUpdate,
  ServiceOrderStatus,
  ServiceOrderUpdate,
} from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type ServiceOrderExtensions = {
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

/** Every call returns the whole order, so the screen redraws totals from one source. */
export function createServiceOrderExtensions(
  http: HttpHelpers,
  basePath: string
): ServiceOrderExtensions {
  return {
    getDetail: (id) => http.get<ServiceOrder>(`${basePath}/${id}`),
    updateDetails: (id, changes) => http.put<ServiceOrder>(`${basePath}/${id}`, changes),
    changeStatus: (id, status) => http.post<ServiceOrder>(`${basePath}/${id}/status`, { status }),
    addItem: (id, item) => http.post<ServiceOrder>(`${basePath}/${id}/items`, item),
    updateItem: (id, itemId, changes) =>
      http.put<ServiceOrder>(`${basePath}/${id}/items/${itemId}`, changes),
    removeItem: (id, itemId) => http.delete<ServiceOrder>(`${basePath}/${id}/items/${itemId}`),
  };
}
