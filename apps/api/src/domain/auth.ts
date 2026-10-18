/** Roles a user can hold inside a shop. Mirrors the MembershipRole enum in the schema. */
export type MembershipRole = 'owner' | 'front_desk' | 'mechanic';

export interface UserCredentials {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  /** Oldest first: the first one is the shop a new session opens in. */
  memberships: { shopId: string; role: MembershipRole }[];
}

export interface SessionRecord {
  id: string;
  userId: string;
  shopId: string;
  /** The user's role in the session's shop; null if the membership was removed. */
  role: MembershipRole | null;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
  revokedAt: Date | null;
}

export interface NewSession {
  userId: string;
  shopId: string;
  accessTokenHash: string;
  refreshTokenHash: string;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  /** Seconds until the access token expires, as @core/core's TokenResponse expects. */
  expiresIn: number;
}

/** Who is calling and in which shop. Every authenticated handler scopes its queries by shopId. */
export interface AuthContext {
  sessionId: string;
  userId: string;
  shopId: string;
  role: MembershipRole;
}

export interface Profile {
  user: { id: string; email: string; name: string };
  shop: { id: string; name: string; slug: string; currency: string; logoUrl: string | null };
  role: MembershipRole;
}
