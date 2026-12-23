import { describe, expect, it } from 'vitest';

import { ConfigSchema } from './config-schema.js';

const PUBLIC = 'https://taller.example.com';

const productionEnv = (overrides: Record<string, string> = {}) => ({
  NODE_ENV: 'production',
  CARSTATUS_DATABASE_URL: 'postgresql://carstatus@127.0.0.1:5432/carstatus_app',
  IAM_URL: 'http://localhost:4101',
  IAM_JWT_ISSUER: 'corehub-iam',
  CORS_ORIGIN: PUBLIC,
  PORTAL_URL: PUBLIC,
  PUBLIC_API_URL: `${PUBLIC}/api`,
  ...overrides,
});

const failingPaths = (env: Record<string, string>) => {
  const result = ConfigSchema.safeParse(env);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
};

describe('ConfigSchema', () => {
  it('accepts public URLs in production, with loopback only for server-to-server ones', () => {
    expect(failingPaths(productionEnv())).toEqual([]);
  });

  it('refuses the localhost defaults in production', () => {
    const env = productionEnv();
    delete (env as Partial<typeof env>).CORS_ORIGIN;
    delete (env as Partial<typeof env>).PORTAL_URL;
    delete (env as Partial<typeof env>).PUBLIC_API_URL;

    expect(failingPaths(env)).toEqual(['CORS_ORIGIN', 'PORTAL_URL', 'PUBLIC_API_URL']);
  });

  it.each([
    ['CORS_ORIGIN', `${PUBLIC},http://localhost:3021`],
    ['PORTAL_URL', 'http://127.0.0.1:3021'],
    ['PUBLIC_API_URL', 'http://[::1]:3011/api'],
    ['STORAGE_PUBLIC_ENDPOINT', 'http://0.0.0.0:9000'],
  ])('refuses %s=%s in production', (key, value) => {
    expect(failingPaths(productionEnv({ [key]: value }))).toEqual([key]);
  });

  it('accepts a host that only starts with "localhost"', () => {
    expect(failingPaths(productionEnv({ PORTAL_URL: 'https://localhost.example.com' }))).toEqual(
      []
    );
  });

  it('lets the local Docker opt out explicitly', () => {
    const env = productionEnv({
      CORS_ORIGIN: 'http://localhost:3021,http://192.168.1.20:3021',
      PORTAL_URL: 'http://localhost:3021',
      PUBLIC_API_URL: 'http://localhost:3011/api',
      ALLOW_LOOPBACK_URLS: 'true',
    });

    expect(failingPaths(env)).toEqual([]);
  });

  it('keeps the localhost defaults outside production', () => {
    const env = productionEnv({ NODE_ENV: 'development' });
    delete (env as Partial<typeof env>).PORTAL_URL;

    expect(failingPaths(env)).toEqual([]);
  });

  it('refuses test sessions in production, even with loopback URLs allowed', () => {
    expect(
      failingPaths(productionEnv({ TEST_SESSIONS_ENABLED: 'true', ALLOW_LOOPBACK_URLS: 'true' }))
    ).toEqual(['TEST_SESSIONS_ENABLED']);
  });

  it('allows test sessions outside production', () => {
    expect(
      failingPaths(productionEnv({ NODE_ENV: 'development', TEST_SESSIONS_ENABLED: 'true' }))
    ).toEqual([]);
  });
});
