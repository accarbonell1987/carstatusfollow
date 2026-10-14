/**
 * Domain Services Registry
 *
 * Orchestrates the creation and caching of all domain services.
 * Services are created lazily on first access (singleton pattern).
 *
 * To add custom methods beyond CRUD, use the extension pattern:
 * @see ./extensions/ for examples
 */
import type { DomainServices } from './types';

// ─── Singleton Instance ────────────────────────────────

let _services: DomainServices | null = null;

// ─── Public API ────────────────────────────────────────

/**
 * Get or create the domain services singleton.
 * Call this after coreServices is initialized.
 *
 * Empty by design: this app has no domain resources yet. Register your first
 * one by uncommenting the imports below and adding it to the object.
 *
 * @example
 * ```ts
 * import { coreServices } from '@/lib/services';
 * import type { User, UserCreate, UserUpdate } from '@/types/entities';
 *
 * export function getDomainServices(): DomainServices {
 *   if (!_services) {
 *     const { createService } = coreServices;
 *
 *     _services = {
 *       users: createService<User, UserCreate, UserUpdate>('/users'),
 *
 *       // With custom methods — see ./extensions/
 *       // users: createService<User, UserCreate, UserUpdate, UserExtensions>(
 *       //   '/users',
 *       //   createUserExtensions,
 *       // ),
 *     };
 *   }
 *
 *   return _services;
 * }
 * ```
 */
export function getDomainServices(): DomainServices {
  _services ??= {};

  return _services;
}

/**
 * Reset services singleton.
 * Useful for testing or when auth context changes.
 */
export function resetDomainServices(): void {
  _services = null;
}
