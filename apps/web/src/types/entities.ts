/**
 * Domain Entity Types
 *
 * TypeScript types that mirror the API schemas. Domain services use these for
 * type-safe calls. Note the `?: T | undefined` shape: `exactOptionalPropertyTypes` is on.
 */

// ─── Session ───────────────────────────────────────────

export type StaffRole = 'owner' | 'front_desk' | 'mechanic';

/**
 * The signed-in staff member, the shop they are working in and their role there.
 * Mirrors `GET /auth/me`.
 */
export interface StaffProfile {
  user: { id: string; email: string; name: string };
  shop: { id: string; name: string; slug: string; currency: string };
  role: StaffRole;
}

/**
 * The session resource behind `/auth`. It has no CRUD of its own: `createService` needs an
 * entity with an id, and every real call lives in `createSessionExtensions`.
 */
export interface Session {
  id: string;
}
