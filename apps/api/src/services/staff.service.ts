import type { AuthContext, MembershipRole } from '../domain/auth.js';
import type { NewStaffMember, StaffMember } from '../domain/staff.js';
import {
  CannotManageSelfError,
  LastOwnerError,
  NotFoundError,
  SharedAccountError,
  StaffMemberExistsError,
} from '../errors.js';
import { hashPassword } from '../lib/password.js';
import type { StaffRepository } from '../repositories/staff/index.js';

export interface StaffServiceOptions {
  /** Injected so revocation times can be asserted. */
  now?: (() => Date) | undefined;
}

/**
 * The owner's view of the team. Every method is scoped to the caller's shop.
 *
 * An account (email and password) is shared by every shop the person works in, so the shop
 * controls its credentials only while no other shop depends on them:
 * - Adding an email that already has an account adds a membership. If the account belongs to
 *   another shop, its name and password stay the person's own; if it belongs to none (it was
 *   removed from every team), this shop takes it over with the name and password given.
 * - Resetting a password is refused for an account that also belongs to another shop.
 *
 * Owners manage everybody but themselves: their own role, membership and password are not
 * theirs to break by accident (the password changes from their account, with the current one).
 */
export class StaffService {
  private readonly now: () => Date;

  constructor(
    private readonly repository: StaffRepository,
    options: StaffServiceOptions = {}
  ) {
    this.now = options.now ?? (() => new Date());
  }

  list(shopId: string): Promise<StaffMember[]> {
    return this.repository.listMembers(shopId);
  }

  async get(shopId: string, userId: string): Promise<StaffMember> {
    const member = await this.repository.findMember(shopId, userId);
    if (!member) {
      throw new NotFoundError('Staff member', userId);
    }
    return member;
  }

  async add(shopId: string, input: NewStaffMember): Promise<StaffMember> {
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    const account = await this.repository.findAccountByEmail(email);

    if (!account) {
      const passwordHash = await hashPassword(input.password);
      const userId = await this.repository.createMember(shopId, {
        name,
        email,
        passwordHash,
        role: input.role,
      });
      return this.get(shopId, userId);
    }

    if (account.shopIds.includes(shopId)) {
      throw new StaffMemberExistsError();
    }
    if (account.shopIds.length === 0) {
      await this.repository.updateAccount(account.id, {
        name,
        passwordHash: await hashPassword(input.password),
      });
      await this.repository.revokeSessions(account.id, this.now());
    }
    await this.repository.addMembership(shopId, account.id, input.role);
    return this.get(shopId, account.id);
  }

  async changeRole(actor: AuthContext, userId: string, role: MembershipRole): Promise<StaffMember> {
    const member = await this.getOther(actor, userId);
    if (member.role === 'owner' && role !== 'owner') {
      await this.assertAnotherOwner(actor.shopId);
    }
    await this.repository.updateRole(actor.shopId, userId, role);
    return this.get(actor.shopId, userId);
  }

  async remove(actor: AuthContext, userId: string): Promise<void> {
    const member = await this.getOther(actor, userId);
    if (member.role === 'owner') {
      await this.assertAnotherOwner(actor.shopId);
    }
    await this.repository.removeMembership(actor.shopId, userId);
    // The membership is gone, so these sessions already fail; revoking them makes it explicit
    // and keeps them dead if the person is ever added back.
    await this.repository.revokeSessions(userId, this.now(), { shopId: actor.shopId });
  }

  async resetPassword(actor: AuthContext, userId: string, password: string): Promise<void> {
    const member = await this.getOther(actor, userId);
    if (member.hasOtherShops) {
      throw new SharedAccountError();
    }
    await this.repository.updateAccount(userId, { passwordHash: await hashPassword(password) });
    await this.repository.revokeSessions(userId, this.now());
  }

  private async getOther(actor: AuthContext, userId: string): Promise<StaffMember> {
    if (userId === actor.userId) {
      throw new CannotManageSelfError();
    }
    return this.get(actor.shopId, userId);
  }

  /** A shop without an owner could never manage its team again. */
  private async assertAnotherOwner(shopId: string): Promise<void> {
    if ((await this.repository.countOwners(shopId)) <= 1) {
      throw new LastOwnerError();
    }
  }
}

/** Emails are stored lowercase, so sign-in and uniqueness ignore case. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
