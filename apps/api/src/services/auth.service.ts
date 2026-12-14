import type {
  AuthContext,
  IamClaims,
  IamIdentity,
  Profile,
  StoredMember,
  StoredUser,
  UserIdentity,
} from '../domain/auth.js';
import { getRoleFromClaims, isOrganizationAdmin, normalizeEmail } from '../domain/auth.js';
import { PLAN_MODULES, type PlanModule } from '../domain/plan.js';
import {
  EntitlementRequiredError,
  PlanUserLimitError,
  UnauthorizedError,
  UserNotFoundError,
} from '../errors.js';
import type { AuthRepository } from '../repositories/auth/index.js';

export interface AuthServiceOptions {
  verifyAccessToken: (token: string) => Promise<IamClaims | null>;
  getIdentity: (token: string) => Promise<IamIdentity | null>;
  /** Runs once per shop created on first sign-in: the suggested starter catalog. */
  onShopCreated?: ((shopId: string) => Promise<unknown>) | undefined;
  /**
   * The CarStatus modules the tenant holds (plan, trial or grant); none means no access.
   * Omitted: no check, every module.
   */
  getModules?: ((tenantId: string) => Promise<PlanModule[]>) | undefined;
  /**
   * How many people the tenant's plan lets into CarStatus; undefined caps nothing. Omitted:
   * no cap.
   */
  getUserLimit?: ((tenantId: string) => Promise<number | undefined>) | undefined;
  /** Runs for every request that resolves to a caller: usage metrics count active people. */
  onAuthenticated?: ((context: AuthContext) => void) | undefined;
}

/**
 * Sign-in lives in the core-platform IAM; this resolves its access token to a shop and a
 * role. A tenant is a shop: the first request of a tenant creates (or links) its shop, and
 * the first request of a user creates their account there, from what the IAM says about
 * them. The role is re-read from every token, so a change made in the hub applies on the
 * next token without anyone touching CarStatus. Email and name belong to the IAM too: the
 * local copy follows it (token claim, /auth/me, and the IAM's internal call), always matched
 * by `iam_user_id`, never by email.
 */
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly options: AuthServiceOptions
  ) {}

  /** Resolves a bearer token to its caller, or null when it cannot be used. */
  async authenticate(accessToken: string): Promise<AuthContext | null> {
    const context = await this.resolveCaller(accessToken);
    if (context) {
      this.options.onAuthenticated?.(context);
    }
    return context;
  }

  private async resolveCaller(accessToken: string): Promise<AuthContext | null> {
    const claims = await this.options.verifyAccessToken(accessToken);
    if (!claims) {
      return null;
    }
    const modules = this.options.getModules
      ? await this.options.getModules(claims.tenantId)
      : [...PLAN_MODULES];
    if (modules.length === 0) {
      throw new EntitlementRequiredError();
    }
    const role = getRoleFromClaims(claims);
    const member = await this.repository.findMember(claims.iamUserId, claims.tenantId);
    if (member) {
      if (member.role !== role) {
        await this.repository.setRole(member.userId, member.shopId, role);
      }
      await this.syncEmailClaim(member, claims.email);
      return {
        sessionId: claims.tokenId,
        userId: member.userId,
        shopId: member.shopId,
        role,
        modules,
      };
    }
    await this.checkUserLimit(claims);
    const identity = await this.options.getIdentity(accessToken);
    if (!identity) {
      return null;
    }
    const provisioned = await this.repository.provisionMember({
      iamUserId: claims.iamUserId,
      email: identity.email,
      name: identity.name,
      tenantId: claims.tenantId,
      tenantSlug: claims.tenantSlug,
      shopName: identity.tenantName,
      role,
    });
    if (provisioned.isNewShop) {
      await this.options.onShopCreated?.(provisioned.shopId);
    }
    return {
      sessionId: claims.tokenId,
      userId: provisioned.userId,
      shopId: provisioned.shopId,
      role,
      modules,
    };
  }

  /**
   * A new person takes a seat of the plan the first time they open CarStatus; past the cap
   * they are turned away and nobody already working is. The organization's admins always get
   * in, so a shop over its cap (after moving down a plan) can still be run and fixed.
   */
  private async checkUserLimit(claims: IamClaims): Promise<void> {
    if (isOrganizationAdmin(claims.tenantRole)) {
      return;
    }
    const limit = await this.options.getUserLimit?.(claims.tenantId);
    if (limit === undefined) {
      return;
    }
    if ((await this.repository.countMembers(claims.tenantId)) >= limit) {
      throw new PlanUserLimitError(limit);
    }
  }

  /**
   * A token carries the email the IAM holds now. A different one means it changed in Corehub
   * since CarStatus copied it; a failed write must not keep anyone out, the old copy still
   * names the person.
   */
  private async syncEmailClaim(member: StoredMember, claimedEmail: string | null): Promise<void> {
    if (claimedEmail === null || claimedEmail.trim() === '') {
      return;
    }
    const email = normalizeEmail(claimedEmail);
    if (email === member.email) {
      return;
    }
    await this.repository.updateUserIdentity(member.userId, { email }).catch((error: unknown) => {
      console.warn(`The email of user ${member.userId} was not updated from the token`, error);
    });
  }

  /**
   * The shop's name is its organization's, and the person's email and name are theirs in
   * the IAM, all edited in the core-platform hub. Re-read each time the app opens (it loads
   * the profile), so a change there shows here on the next visit. An IAM that does not
   * answer leaves everything as it is.
   */
  async syncIdentity(context: AuthContext, accessToken: string): Promise<void> {
    const identity = await this.options.getIdentity(accessToken);
    if (!identity) {
      return;
    }
    await this.repository.setShopName(context.shopId, identity.tenantName);
    const user = await this.repository.findUser(context.userId);
    if (user) {
      await this.applyIdentity(user, identity);
    }
  }

  /**
   * The IAM's own call when someone's email or name changes there (a SuperAdmin fixing an
   * email, say), so CarStatus does not wait for that person to open the app.
   */
  async updateIdentity(iamUserId: string, identity: UserIdentity): Promise<StoredUser> {
    const user = await this.repository.findUserByIamUserId(iamUserId);
    if (!user) {
      throw new UserNotFoundError(iamUserId);
    }
    return this.applyIdentity(user, identity);
  }

  /** Writes only what changed; a blank value from the IAM never erases the copy. */
  private async applyIdentity(user: StoredUser, identity: UserIdentity): Promise<StoredUser> {
    const email = normalizeEmail(identity.email);
    const name = identity.name.trim();
    const changes: Partial<UserIdentity> = {
      ...(email !== '' && email !== user.email ? { email } : {}),
      ...(name !== '' && name !== user.name ? { name } : {}),
    };
    if (Object.keys(changes).length === 0) {
      return user;
    }
    await this.repository.updateUserIdentity(user.id, changes);
    return { ...user, ...changes };
  }

  async getProfile(context: AuthContext): Promise<Profile> {
    const profile = await this.repository.getProfile(context.userId, context.shopId);
    if (!profile) {
      throw new UnauthorizedError();
    }
    return { ...profile, modules: context.modules };
  }
}
