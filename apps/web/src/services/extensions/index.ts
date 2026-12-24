/**
 * Service Extensions Barrel
 *
 * Export all extension types and factories from a single location.
 * Add new extensions here as they are created.
 *
 * @example Creating an extension:
 *
 * 1. Create the extension file (e.g., user.extensions.ts):
 *
 * ```ts
 * import type { BatchCreateResult, HttpHelpers } from '@core/core/services';
 * import type { BatchCreateUsersInput, User } from '@/types/entities';
 *
 * // Define the extension type
 * export type UserExtensions = {
 *   batchCreate: (data: BatchCreateUsersInput) => Promise<BatchCreateResult<User>>;
 * };
 *
 * // Create the factory function
 * export function createUserExtensions(http: HttpHelpers, basePath: string): UserExtensions {
 *   return {
 *     batchCreate: async (data) => {
 *       const response = await http.post<{ success: true; data: BatchCreateResult<User> }>(
 *         `${basePath}/batch`,
 *         data
 *       );
 *       return response.data;
 *     },
 *   };
 * }
 * ```
 *
 * 2. Export from this barrel:
 *
 * ```ts
 * export { createUserExtensions, type UserExtensions } from './user.extensions';
 * ```
 *
 * 3. Use in domain-services.ts:
 *
 * ```ts
 * import { createUserExtensions, type UserExtensions } from './extensions';
 *
 * users: createService<User, UserCreate, UserUpdate, UserExtensions>(
 *   '/users',
 *   createUserExtensions
 * ),
 * ```
 */

export { createDashboardExtensions, type DashboardExtensions } from './dashboard.extensions';
export { createSessionExtensions, type SessionExtensions } from './session.extensions';
export { createPhotoMethods, type FormPoster, type PhotoMethods } from './photo.extensions';
export {
  createServiceOrderExtensions,
  type ServiceOrderExtensions,
} from './service-order.extensions';
export { createMaintenanceExtensions, type MaintenanceExtensions } from './maintenance.extensions';
export { createShopExtensions, type ShopExtensions } from './shop.extensions';
export { createCatalogExtensions, type CatalogExtensions } from './catalog.extensions';
export {
  createVehicleExtensions,
  type FileGetter,
  type VehicleExtensions,
} from './vehicle.extensions';
export {
  createVehicleCatalogExtensions,
  type VehicleCatalogExtensions,
} from './vehicle-catalog.extensions';
export { createCustomerExtensions, type CustomerExtensions } from './customer.extensions';
export { createNomenclatorExtensions, type NomenclatorExtensions } from './nomenclator.extensions';
export { createAssistantExtensions, type AssistantExtensions } from './assistant.extensions';
export {
  createCustomerNoticeExtensions,
  type CustomerNoticeExtensions,
} from './customer-notice.extensions';
export {
  createPortalExtensions,
  type PortalClient,
  type PortalExtensions,
} from './portal.extensions';
export { createAppointmentExtensions, type AppointmentExtensions } from './appointment.extensions';
export { createRepairJobExtensions, type RepairJobExtensions } from './repair-job.extensions';
export {
  createFeedbackExtensions,
  toFeedbackForm,
  type FeedbackExtensions,
} from './feedback.extensions';
export { createPlanExtensions, type PlanExtensions } from './plan.extensions';
export { createTeamExtensions, type TeamExtensions } from './team.extensions';
export { createPartExtensions, type PartExtensions } from './part.extensions';
