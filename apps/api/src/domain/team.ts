import { CARSTATUS_PRODUCT_ID, MEMBERSHIP_ROLES, type MembershipRole } from './auth.js';

/**
 * The team lives in the core-platform IAM: the organization's admin invites people from
 * Corehub, and CarStatus only says which CarStatus role each one holds. These are the IAM's
 * shapes, as much of them as the team screen needs.
 */
export interface DirectoryRole {
  id: string;
  productId: string;
  key: string;
  name: string;
}

export interface DirectoryMember {
  id: string;
  email: string;
  fullName: string | null;
  /** The hub-wide role: `TenantAdmin` and `SuperAdmin` run every product of the tenant. */
  tenantRole: string;
  status: string;
  /** Every product role the member holds, CarStatus's and other products' alike. */
  productRoles: DirectoryRole[];
}

/** One person of the organization, as the CarStatus team screen shows them. */
export interface TeamMember {
  id: string;
  email: string;
  name: string | null;
  /** Organization admins are owners in CarStatus whatever role they hold, so it is not theirs to change. */
  isAdmin: boolean;
  /** Still to accept the invitation and sign in for the first time, or suspended in Corehub. */
  status: 'active' | 'pending' | 'suspended';
  /** The CarStatus role given in the IAM; null when none was, which signs in as front desk. */
  role: MembershipRole | null;
}

const ADMIN_ROLES = ['TenantAdmin', 'SuperAdmin'];

export function isCarStatusRole(role: DirectoryRole): boolean {
  return role.productId === CARSTATUS_PRODUCT_ID;
}

function toMembershipRole(key: string | undefined): MembershipRole | null {
  return MEMBERSHIP_ROLES.find((role) => role === key) ?? null;
}

function toStatus(status: string): TeamMember['status'] {
  if (status === 'active' || status === 'suspended') {
    return status;
  }
  return 'pending';
}

export function toTeamMember(member: DirectoryMember): TeamMember {
  return {
    id: member.id,
    email: member.email,
    name: member.fullName,
    isAdmin: ADMIN_ROLES.includes(member.tenantRole),
    status: toStatus(member.status),
    role: toMembershipRole(member.productRoles.find(isCarStatusRole)?.key),
  };
}

/**
 * The role ids to send the IAM for a member: it replaces all of them at once, so the roles
 * the member holds in other products go back untouched and only CarStatus's changes.
 */
export function withCarStatusRole(
  current: readonly DirectoryRole[],
  carStatusRoleId: string | null
): string[] {
  const others = current.filter((role) => !isCarStatusRole(role)).map((role) => role.id);
  return carStatusRoleId ? [...others, carStatusRoleId] : others;
}
