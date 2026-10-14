/**
 * Domain Services Types
 *
 * Shared type definitions for the domain services layer.
 */

// Uncomment as you register your first resource:
// import type { CrudService } from '@core/core/services';
// import type { User, UserCreate, UserUpdate } from '@/types/entities';

// ─── Domain Services Interface ─────────────────────────

/**
 * All domain services available in the application.
 *
 * One entry per API resource. Declare it here, then build it in
 * `getDomainServices()`. For custom methods beyond CRUD, see ./extensions/
 *
 * @example
 * ```ts
 * export interface DomainServices {
 *   users: CrudService<User, UserCreate, UserUpdate>;
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- a new app has no resources yet; drop this line when you add the first one.
export interface DomainServices {}
