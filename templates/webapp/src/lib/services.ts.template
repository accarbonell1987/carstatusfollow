import type { AuthStrategy, TokenResponse } from '@core/core/auth';
import { createServicesStore } from '@core/core/react';
import { createCoreServices } from '@core/core/services';

// ─── Auth strategy ─────────────────────────────────────

/**
 * Noop auth strategy for unauthenticated API access.
 *
 * The api-example currently doesn't require authentication,
 * so we use a simple pass-through strategy.
 * Replace with OAuth/API auth when implementing real authentication.
 */
const noopAuthStrategy: AuthStrategy = {
  requestToken: (): Promise<TokenResponse> =>
    Promise.resolve({
      accessToken: '',
      refreshToken: '',
      expiresIn: 0,
    }),
  refreshToken: (): Promise<TokenResponse> =>
    Promise.resolve({
      accessToken: '',
      refreshToken: '',
      expiresIn: 0,
    }),
};

// ─── Core services ─────────────────────────────────────

/**
 * Core services configured to connect to this project's API.
 *
 * The generator writes NEXT_PUBLIC_API_URL into .env; the fallback below matches
 * the CLI's default API port (apiStartPort in @core/cli) so a generated webapp
 * still reaches a generated API when the env var is missing.
 */
const coreServices = createCoreServices({
  auth: { type: 'custom', strategy: noopAuthStrategy },
  baseUrl: process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3010/api',
});

// ─── Zustand store + hooks ─────────────────────────────

export const { store, useServices, useServicesStore } = createServicesStore();

export { coreServices };
