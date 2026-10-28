import type { AuthContext, IamClaims, IamIdentity, Profile } from '../domain/auth.js';
import { getRoleFromClaims, isOrganizationAdmin } from '../domain/auth.js';
import { PLAN_MODULES, type PlanModule } from '../domain/plan.js';
import { EntitlementRequiredError, PlanUserLimitError, UnauthorizedError } from '../errors.js';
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
 * next token without anyone touching CarStatus.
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
   * The shop's name is its organization's, edited in the core-platform hub. Re-read each
   * time the app opens (it loads the profile), so a rename there shows here on the next visit.
   * An IAM that does not answer leaves the name as it is.
   */
  async syncShopName(context: AuthContext, accessToken: string): Promise<void> {
    const identity = await this.options.getIdentity(accessToken);
    if (identity) {
      await this.repository.setShopName(context.shopId, identity.tenantName);
    }
  }

  async getProfile(context: AuthContext): Promise<Profile> {
    const profile = await this.repository.getProfile(context.userId, context.shopId);
    if (!profile) {
      throw new UnauthorizedError();
    }
    return { ...profile, modules: context.modules };
  }
}
