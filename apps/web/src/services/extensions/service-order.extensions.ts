import type { HttpHelpers } from '@core/core/services';

import type {
  ServiceOrder,
  ServiceOrderPhoto,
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
  listPhotos: (id: string) => Promise<ServiceOrderPhoto[]>;
  uploadPhoto: (id: string, photo: Blob, caption?: string) => Promise<ServiceOrderPhoto>;
  removePhoto: (id: string, photoId: string) => Promise<void>;
};

/**
 * Sends a multipart form. HttpHelpers.post always sends JSON (the client's default header
 * makes axios turn a FormData into JSON), so uploads go through the raw client.
 */
export type FormPoster = <R>(path: string, form: FormData) => Promise<R>;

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
    listPhotos: (id) => http.get<ServiceOrderPhoto[]>(`${basePath}/${id}/photos`),
    uploadPhoto: (id, photo, caption) => {
      const form = new FormData();
      form.append('file', photo, 'photo');
      if (caption) {
        form.append('caption', caption);
      }
      return postForm<ServiceOrderPhoto>(`${basePath}/${id}/photos`, form);
    },
    removePhoto: async (id, photoId) => {
      await http.delete(`${basePath}/${id}/photos/${photoId}`);
    },
  });
}
