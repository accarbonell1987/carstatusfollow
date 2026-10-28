import type {
  MemberRecord,
  MembershipRole,
  NewMember,
  StaffContact,
  StoredProfile,
} from '../../domain/auth.js';

/** The local side of an IAM identity: which shop a tenant is, and who works there. */
export interface AuthRepository {
  findMember(iamUserId: string, tenantId: string): Promise<MemberRecord | null>;
  /**
   * Links or creates the tenant's shop, the user and their membership. Idempotent.
   * `isNewShop` is true only when this call created the shop.
   */
  provisionMember(member: NewMember): Promise<MemberRecord & { isNewShop: boolean }>;
  setRole(userId: string, shopId: string, role: MembershipRole): Promise<void>;
  setShopName(shopId: string, name: string): Promise<void>;
  getProfile(userId: string, shopId: string): Promise<StoredProfile | null>;
  /** How many people have signed in to the tenant's shop; 0 before it exists. */
  countMembers(tenantId: string): Promise<number>;
  /**
   * Drops the memberships of people the IAM no longer lists in the shop's organization, so
   * someone who left stops holding a seat of the plan. Their records keep their name.
   */
  removeMembersExcept(shopId: string, iamUserIds: readonly string[]): Promise<void>;
  /** The shop's owners, for the news only they get. */
  listOwners(shopId: string): Promise<StaffContact[]>;
}
