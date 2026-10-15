import type { MembershipRole } from './auth.js';

/** A person on a shop's team, as the owner manages them. `id` is the user's id. */
export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: MembershipRole;
  /**
   * The account also belongs to another shop. Its credentials are then the person's own, not
   * this shop's: the owner can manage the membership but cannot reset the password.
   */
  hasOtherShops: boolean;
}

export interface NewStaffMember {
  name: string;
  email: string;
  role: MembershipRole;
  /** Used only when the account is new or belongs to no other shop. */
  password: string;
}

/** A user account: the sign-in identity, shared by every shop the person works in. */
export interface Account {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  /** Shops the account is a member of. */
  shopIds: string[];
}

export interface AccountChanges {
  name?: string | undefined;
  email?: string | undefined;
  passwordHash?: string | undefined;
}

/** Which of a user's sessions to revoke; without filters, all of them. */
export interface SessionRevocation {
  /** Only the sessions opened in this shop. */
  shopId?: string | undefined;
  /** Keeps this one alive: the session that made the change. */
  exceptSessionId?: string | undefined;
}
