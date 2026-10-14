import type { NewSession, Profile, SessionRecord, UserCredentials } from '../../domain/auth.js';

export interface AuthRepository {
  findUserByEmail(email: string): Promise<UserCredentials | null>;
  createSession(session: NewSession): Promise<{ id: string }>;
  findSessionByAccessTokenHash(hash: string): Promise<SessionRecord | null>;
  findSessionByRefreshTokenHash(hash: string): Promise<SessionRecord | null>;
  rotateSession(id: string, tokens: Omit<NewSession, 'userId' | 'shopId'>): Promise<void>;
  revokeSession(id: string, revokedAt: Date): Promise<void>;
  getProfile(userId: string, shopId: string): Promise<Profile | null>;
}
