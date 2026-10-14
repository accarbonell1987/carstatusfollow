import type {
  AuthContext,
  NewSession,
  Profile,
  SessionRecord,
  SessionTokens,
} from '../domain/auth.js';
import {
  InvalidCredentialsError,
  InvalidRefreshTokenError,
  NoShopAccessError,
  UnauthorizedError,
} from '../errors.js';
import { verifyPassword } from '../lib/password.js';
import { generateSessionToken, hashSessionToken } from '../lib/session-token.js';
import type { AuthRepository } from '../repositories/auth/index.js';

export interface AuthServiceOptions {
  accessTokenTtlSeconds: number;
  refreshTokenTtlDays: number;
  /** Injected so expiry rules can be tested without waiting. */
  now?: (() => Date) | undefined;
}

const SECONDS_PER_DAY = 86_400;

/**
 * Issues and validates opaque bearer tokens. The token pair matches @core/core's
 * TokenResponse, so the web's auth interceptor can attach and refresh them unchanged.
 */
export class AuthService {
  private readonly now: () => Date;

  constructor(
    private readonly repository: AuthRepository,
    private readonly options: AuthServiceOptions
  ) {
    this.now = options.now ?? (() => new Date());
  }

  async login(email: string, password: string): Promise<SessionTokens> {
    const user = await this.repository.findUserByEmail(email);
    // Same error whether the email or the password is wrong, so the response does not
    // reveal which emails have accounts.
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new InvalidCredentialsError();
    }
    const [firstMembership] = user.memberships;
    if (!firstMembership) {
      throw new NoShopAccessError();
    }
    const { tokens, hashes } = this.issueTokens();
    await this.repository.createSession({
      userId: user.id,
      shopId: firstMembership.shopId,
      ...hashes,
    });
    return tokens;
  }

  async refresh(refreshToken: string): Promise<SessionTokens> {
    const session = await this.repository.findSessionByRefreshTokenHash(
      hashSessionToken(refreshToken)
    );
    if (!session || !this.isUsable(session, session.refreshExpiresAt)) {
      throw new InvalidRefreshTokenError();
    }
    // Rotation: the old refresh token stops working the moment a new pair is issued.
    const { tokens, hashes } = this.issueTokens();
    await this.repository.rotateSession(session.id, hashes);
    return tokens;
  }

  /** Resolves a bearer token to its caller, or null when it cannot be used. */
  async authenticate(accessToken: string): Promise<AuthContext | null> {
    const session = await this.repository.findSessionByAccessTokenHash(
      hashSessionToken(accessToken)
    );
    if (!session?.role || !this.isUsable(session, session.accessExpiresAt)) {
      return null;
    }
    return {
      sessionId: session.id,
      userId: session.userId,
      shopId: session.shopId,
      role: session.role,
    };
  }

  async logout(context: AuthContext): Promise<void> {
    await this.repository.revokeSession(context.sessionId, this.now());
  }

  async getProfile(context: AuthContext): Promise<Profile> {
    const profile = await this.repository.getProfile(context.userId, context.shopId);
    if (!profile) {
      throw new UnauthorizedError();
    }
    return profile;
  }

  private isUsable(session: SessionRecord, expiresAt: Date): boolean {
    return session.revokedAt === null && expiresAt.getTime() > this.now().getTime();
  }

  private issueTokens(): { tokens: SessionTokens; hashes: Omit<NewSession, 'userId' | 'shopId'> } {
    const accessToken = generateSessionToken();
    const refreshToken = generateSessionToken();
    const issuedAt = this.now().getTime();
    return {
      tokens: { accessToken, refreshToken, expiresIn: this.options.accessTokenTtlSeconds },
      hashes: {
        accessTokenHash: hashSessionToken(accessToken),
        refreshTokenHash: hashSessionToken(refreshToken),
        accessExpiresAt: new Date(issuedAt + this.options.accessTokenTtlSeconds * 1000),
        refreshExpiresAt: new Date(
          issuedAt + this.options.refreshTokenTtlDays * SECONDS_PER_DAY * 1000
        ),
      },
    };
  }
}
