import type { AuthContext } from '../domain/auth.js';
import { CurrentPasswordIncorrectError, EmailTakenError, UnauthorizedError } from '../errors.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import type { StaffRepository } from '../repositories/staff/index.js';

import { normalizeEmail } from './staff.service.js';

export interface AccountServiceOptions {
  /** Injected so revocation times can be asserted. */
  now?: (() => Date) | undefined;
}

export interface AccountProfile {
  id: string;
  name: string;
  email: string;
}

/** What any signed-in person can change about their own account, in every shop at once. */
export class AccountService {
  private readonly now: () => Date;

  constructor(
    private readonly repository: StaffRepository,
    options: AccountServiceOptions = {}
  ) {
    this.now = options.now ?? (() => new Date());
  }

  async updateProfile(
    context: AuthContext,
    changes: { name?: string | undefined; email?: string | undefined }
  ): Promise<AccountProfile> {
    const account = await this.getAccount(context);
    const name = changes.name?.trim();
    const email = changes.email === undefined ? undefined : normalizeEmail(changes.email);
    if (email !== undefined && email !== account.email) {
      const holder = await this.repository.findAccountByEmail(email);
      if (holder && holder.id !== account.id) {
        throw new EmailTakenError();
      }
    }
    await this.repository.updateAccount(account.id, { name, email });
    const { id, name: savedName, email: savedEmail } = await this.getAccount(context);
    return { id, name: savedName, email: savedEmail };
  }

  /**
   * Asks for the current password so an unattended, signed-in screen is not enough to take
   * the account over. Every other session ends; the one making the change stays signed in.
   */
  async changePassword(
    context: AuthContext,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const account = await this.getAccount(context);
    if (!(await verifyPassword(currentPassword, account.passwordHash))) {
      throw new CurrentPasswordIncorrectError();
    }
    await this.repository.updateAccount(account.id, {
      passwordHash: await hashPassword(newPassword),
    });
    await this.repository.revokeSessions(account.id, this.now(), {
      exceptSessionId: context.sessionId,
    });
  }

  private async getAccount(context: AuthContext) {
    const account = await this.repository.findAccountById(context.userId);
    if (!account) {
      throw new UnauthorizedError();
    }
    return account;
  }
}
