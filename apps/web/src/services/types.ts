/**
 * Domain Services Types
 *
 * Shared type definitions for the domain services layer.
 */
import type { CrudService } from '@core/core/services';

import type { SessionExtensions } from './extensions';

import type { Session } from '@/types/entities';

// ─── Domain Services Interface ─────────────────────────

/**
 * All domain services available in the application.
 *
 * One entry per API resource. Declare it here, then build it in
 * `getDomainServices()`. For custom methods beyond CRUD, see ./extensions/
 */
export interface DomainServices {
  session: CrudService<Session, never, never> & SessionExtensions;
}
