import type { NewSession, Profile, SessionRecord, UserCredentials } from '../../domain/auth.js';

import type { AuthRepository } from './auth.repository.js';

interface StoredSession extends NewSession {
  id: string;
  revokedAt: Date | null;
}

/**
 * In-memory implementation for tests: exercises the real token flow instead of asserting
 * on mock calls. State is public so a test can arrange users and profiles directly.
 */
export class AuthInMemoryRepository implements AuthRepository {
  users: UserCredentials[] = [];
  sessions: StoredSession[] = [];
  profiles: Profile[] = [];

  findUserByEmail(email: string): Promise<UserCredentials | null> {
    return Promise.resolve(this.users.find((user) => user.email === email) ?? null);
  }

  createSession(session: NewSession): Promise<{ id: string }> {
    const id = `session-${String(this.sessions.length + 1)}`;
    this.sessions.push({ ...session, id, revokedAt: null });
    return Promise.resolve({ id });
  }

  findSessionByAccessTokenHash(hash: string): Promise<SessionRecord | null> {
    return Promise.resolve(
      this.toRecord(this.sessions.find((session) => session.accessTokenHash === hash))
    );
  }

  findSessionByRefreshTokenHash(hash: string): Promise<SessionRecord | null> {
    return Promise.resolve(
      this.toRecord(this.sessions.find((session) => session.refreshTokenHash === hash))
    );
  }

  rotateSession(id: string, tokens: Omit<NewSession, 'userId' | 'shopId'>): Promise<void> {
    const session = this.sessions.find((candidate) => candidate.id === id);
    if (session) {
      Object.assign(session, tokens);
    }
    return Promise.resolve();
  }

  revokeSession(id: string, revokedAt: Date): Promise<void> {
    const session = this.sessions.find((candidate) => candidate.id === id);
    if (session) {
      session.revokedAt = revokedAt;
    }
    return Promise.resolve();
  }

  getProfile(userId: string, shopId: string): Promise<Profile | null> {
    return Promise.resolve(
      this.profiles.find((profile) => profile.user.id === userId && profile.shop.id === shopId) ??
        null
    );
  }

  private toRecord(session: StoredSession | undefined): SessionRecord | null {
    if (!session) {
      return null;
    }
    const user = this.users.find((candidate) => candidate.id === session.userId);
    const membership = user?.memberships.find((candidate) => candidate.shopId === session.shopId);
    return {
      id: session.id,
      userId: session.userId,
      shopId: session.shopId,
      role: membership?.role ?? null,
      accessExpiresAt: session.accessExpiresAt,
      refreshExpiresAt: session.refreshExpiresAt,
      revokedAt: session.revokedAt,
    };
  }
}
