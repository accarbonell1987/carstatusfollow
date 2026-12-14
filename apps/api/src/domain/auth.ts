import type { PlanModule } from './plan.js';

/** Roles a user can hold inside a shop. Mirrors the MembershipRole enum in the schema. */
export type MembershipRole = 'owner' | 'front_desk';

export const MEMBERSHIP_ROLES: readonly MembershipRole[] = ['owner', 'front_desk'];

/** CarStatus's product id in the core-platform IAM: plans, roles and entitlements hang off it. */
export const CARSTATUS_PRODUCT_ID = 'carstatus';

/**
 * The claims CarStatus reads from a core-platform IAM access token. `tenantId` is the
 * tenant uuid (the shop), `tenantRole` the hub-wide role, `productRoles` the role keys
 * the tenant admin gave this user inside CarStatus.
 */
export interface IamClaims {
  tokenId: string;
  iamUserId: string;
  tenantId: string;
  tenantSlug: string;
  tenantRole: string;
  productRoles: string[];
  /** The `email` claim; null when the token has none. */
  email: string | null;
}

/** What the IAM says about a user and their tenant the first time CarStatus sees them. */
export interface IamIdentity {
  email: string;
  name: string;
  tenantName: string;
}

/**
 * A person's email and name as CarStatus keeps them. The IAM owns both: CarStatus copies
 * them on the first sign-in and keeps the copy in step (see AuthService.syncIdentity).
 */
export interface UserIdentity {
  email: string;
  name: string;
}

/** A local account and the IAM user it belongs to. */
export interface StoredUser extends UserIdentity {
  id: string;
}

/** Emails are stored trimmed and lowercased, so one address is always the same string. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Who to write to on the staff. */
export interface StaffContact {
  id: string;
  email: string;
  name: string;
}

/** A user's place in the shop of their tenant, as stored locally. */
export interface MemberRecord {
  userId: string;
  shopId: string;
  role: MembershipRole;
}

/** A member as findMember returns it: with the email kept, to compare with the token's. */
export interface StoredMember extends MemberRecord {
  email: string;
}

export interface NewMember {
  iamUserId: string;
  email: string;
  name: string;
  tenantId: string;
  tenantSlug: string;
  shopName: string;
  role: MembershipRole;
}

/** Who is calling and in which shop. Every authenticated handler scopes its queries by shopId. */
export interface AuthContext {
  /** The access token's `jti`. */
  sessionId: string;
  userId: string;
  shopId: string;
  role: MembershipRole;
  /** What the tenant's plan includes, read with the token so each route can check it. */
  modules: PlanModule[];
}

/** The user and shop as stored locally; the session adds the plan's modules. */
export interface StoredProfile {
  user: { id: string; email: string; name: string };
  shop: { id: string; name: string; slug: string; currency: string; logoUrl: string | null };
  role: MembershipRole;
}

export interface Profile extends StoredProfile {
  modules: PlanModule[];
}

/** Organization admins run every product of the tenant from Corehub's hub. */
export function isOrganizationAdmin(tenantRole: string): boolean {
  return tenantRole === 'TenantAdmin' || tenantRole === 'SuperAdmin';
}

/**
 * The shop role a token grants. Tenant admins run the shop; everyone else is a service
 * advisor (`front_desk`), the only other role. A role CarStatus no longer has, like the
 * old `mechanic`, lands there too.
 */
export function getRoleFromClaims(
  claims: Pick<IamClaims, 'tenantRole' | 'productRoles'>
): MembershipRole {
  if (isOrganizationAdmin(claims.tenantRole)) {
    return 'owner';
  }
  return MEMBERSHIP_ROLES.find((role) => claims.productRoles.includes(role)) ?? 'front_desk';
}
