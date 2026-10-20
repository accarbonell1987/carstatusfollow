import type { MemberRecord, MembershipRole, NewMember, StoredProfile } from '../../domain/auth.js';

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
}
