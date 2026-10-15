import type { MembershipRole } from '../../domain/auth.js';
import type {
  Account,
  AccountChanges,
  SessionRevocation,
  StaffMember,
} from '../../domain/staff.js';

/**
 * Users, their memberships and their sessions, for team management and self-service account
 * changes. Membership methods take the shop first: no team query exists without it. Account
 * methods take a user id because an account is shared by every shop the person works in.
 */
export interface StaffRepository {
  /** Ordered by name. */
  listMembers(shopId: string): Promise<StaffMember[]>;
  findMember(shopId: string, userId: string): Promise<StaffMember | null>;
  countOwners(shopId: string): Promise<number>;
  /** The email is matched lowercase, as it is stored. */
  findAccountByEmail(email: string): Promise<Account | null>;
  findAccountById(userId: string): Promise<Account | null>;
  /** Creates the account and its first membership together. Returns the new user id. */
  createMember(
    shopId: string,
    member: { name: string; email: string; passwordHash: string; role: MembershipRole }
  ): Promise<string>;
  addMembership(shopId: string, userId: string, role: MembershipRole): Promise<void>;
  updateRole(shopId: string, userId: string, role: MembershipRole): Promise<boolean>;
  removeMembership(shopId: string, userId: string): Promise<boolean>;
  updateAccount(userId: string, changes: AccountChanges): Promise<void>;
  revokeSessions(userId: string, revokedAt: Date, filter?: SessionRevocation): Promise<void>;
}
