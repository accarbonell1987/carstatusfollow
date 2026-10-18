import { beforeEach, describe, expect, it } from 'vitest';

import type { Profile } from '../domain/auth.js';
import {
  InvalidCredentialsError,
  InvalidRefreshTokenError,
  NoShopAccessError,
  UnauthorizedError,
} from '../errors.js';
import { hashPassword } from '../lib/password.js';
import { AuthInMemoryRepository } from '../repositories/auth/index.js';

import { AuthService } from './auth.service.js';

const START = new Date('2026-10-14T12:00:00.000Z');

describe('AuthService', () => {
  let repository: AuthInMemoryRepository;
  let currentTime: Date;
  let service: AuthService;

  beforeEach(async () => {
    repository = new AuthInMemoryRepository();
    repository.users.push({
      id: 'user-1',
      email: 'owner@example.com',
      name: 'Owner',
      passwordHash: await hashPassword('secret-password'),
      memberships: [
        { shopId: 'shop-1', role: 'owner' },
        { shopId: 'shop-2', role: 'mechanic' },
      ],
    });
    currentTime = START;
    service = new AuthService(repository, {
      accessTokenTtlSeconds: 900,
      refreshTokenTtlDays: 30,
      now: () => currentTime,
    });
  });

  describe('login', () => {
    it('issues a token pair and opens the session in the first shop', async () => {
      const tokens = await service.login('owner@example.com', 'secret-password');

      expect(tokens.expiresIn).toBe(900);
      expect(tokens.accessToken).not.toBe(tokens.refreshToken);
      expect(repository.sessions).toHaveLength(1);
      expect(repository.sessions[0]?.shopId).toBe('shop-1');
      // Only hashes are persisted.
      expect(repository.sessions[0]?.accessTokenHash).not.toBe(tokens.accessToken);
    });

    it('rejects a wrong password and an unknown email with the same error', async () => {
      await expect(service.login('owner@example.com', 'wrong')).rejects.toBeInstanceOf(
        InvalidCredentialsError
      );
      await expect(service.login('nobody@example.com', 'secret-password')).rejects.toBeInstanceOf(
        InvalidCredentialsError
      );
    });

    it('rejects a user without any shop', async () => {
      repository.users.push({
        id: 'user-2',
        email: 'loner@example.com',
        name: 'Loner',
        passwordHash: await hashPassword('secret-password'),
        memberships: [],
      });

      await expect(service.login('loner@example.com', 'secret-password')).rejects.toBeInstanceOf(
        NoShopAccessError
      );
    });
  });

  describe('authenticate', () => {
    it('resolves a fresh access token to the caller and their role', async () => {
      const { accessToken } = await service.login('owner@example.com', 'secret-password');

      expect(await service.authenticate(accessToken)).toEqual({
        sessionId: 'session-1',
        userId: 'user-1',
        shopId: 'shop-1',
        role: 'owner',
      });
    });

    it('returns null for an unknown token', async () => {
      expect(await service.authenticate('made-up')).toBeNull();
    });

    it('returns null once the access token expires', async () => {
      const { accessToken } = await service.login('owner@example.com', 'secret-password');
      currentTime = new Date(START.getTime() + 901 * 1000);

      expect(await service.authenticate(accessToken)).toBeNull();
    });

    it('returns null after logout', async () => {
      const { accessToken } = await service.login('owner@example.com', 'secret-password');
      const context = await service.authenticate(accessToken);
      if (!context) {
        throw new Error('expected a context');
      }
      await service.logout(context);

      expect(await service.authenticate(accessToken)).toBeNull();
    });

    it('returns null when the membership was removed', async () => {
      const { accessToken } = await service.login('owner@example.com', 'secret-password');
      const user = repository.users[0];
      if (user) {
        user.memberships = [];
      }

      expect(await service.authenticate(accessToken)).toBeNull();
    });
  });

  describe('refresh', () => {
    it('rotates both tokens and invalidates the old refresh token', async () => {
      const first = await service.login('owner@example.com', 'secret-password');
      currentTime = new Date(START.getTime() + 3600 * 1000);

      const second = await service.refresh(first.refreshToken);

      expect(second.refreshToken).not.toBe(first.refreshToken);
      expect(await service.authenticate(second.accessToken)).not.toBeNull();
      expect(await service.authenticate(first.accessToken)).toBeNull();
      await expect(service.refresh(first.refreshToken)).rejects.toBeInstanceOf(
        InvalidRefreshTokenError
      );
    });

    it('rejects an expired refresh token', async () => {
      const { refreshToken } = await service.login('owner@example.com', 'secret-password');
      currentTime = new Date(START.getTime() + 31 * 86_400 * 1000);

      await expect(service.refresh(refreshToken)).rejects.toBeInstanceOf(InvalidRefreshTokenError);
    });
  });

  describe('getProfile', () => {
    it('returns the user, shop and role', async () => {
      const profile: Profile = {
        user: { id: 'user-1', email: 'owner@example.com', name: 'Owner' },
        shop: { id: 'shop-1', name: 'Taller', slug: 'taller', currency: 'ARS', logoUrl: null },
        role: 'owner',
      };
      repository.profiles.push(profile);

      expect(
        await service.getProfile({
          sessionId: 's',
          userId: 'user-1',
          shopId: 'shop-1',
          role: 'owner',
        })
      ).toEqual(profile);
    });

    it('throws when the membership no longer exists', async () => {
      await expect(
        service.getProfile({ sessionId: 's', userId: 'user-1', shopId: 'shop-9', role: 'owner' })
      ).rejects.toBeInstanceOf(UnauthorizedError);
    });
  });
});
