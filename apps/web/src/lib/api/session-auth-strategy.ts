import type { AuthStrategy, TokenResponse } from '@core/core/auth';
import { ServiceError } from '@core/core/errors';

// ─── Types ─────────────────────────────────────────────

export interface SignInCredentials {
  email: string;
  password: string;
}

/**
 * Auth strategy for the shop staff session issued by apps/api.
 *
 * `@core/core`'s `ApiAuthStrategy` signs in with fixed credentials on every token request and
 * reads the tokens from the top level of the body. This API answers with the standard envelope
 * and the credentials are typed by a person, so the strategy works in two steps:
 *
 * 1. `login()` exchanges the credentials for tokens and throws `ServiceError` with the API's
 *    error code when they are wrong.
 * 2. `stageTokens()` hands those tokens to the next `requestToken()` call, which is how the
 *    token provider stores them. The password is never kept.
 *
 * With nothing staged, `requestToken()` throws: the token provider turns that into "no token"
 * and the request goes out unauthenticated, so the API answers 401.
 *
 * Lives in `lib/api/` because it must call the API without the shared Axios client: the
 * client's auth interceptor waits on the very refresh this strategy performs.
 */
export interface SessionAuthStrategy extends AuthStrategy {
  login(credentials: SignInCredentials): Promise<TokenResponse>;
  stageTokens(tokens: TokenResponse): void;
}

interface SessionAuthStrategyOptions {
  baseUrl: string;
  fetchFunction?: typeof fetch | undefined;
}

type Envelope<T> =
  { success: true; data: T } | { success: false; error: { code: string; message: string } };

// ─── Factory ───────────────────────────────────────────

export function createSessionAuthStrategy({
  baseUrl,
  fetchFunction = (input, init) => fetch(input, init),
}: SessionAuthStrategyOptions): SessionAuthStrategy {
  let stagedTokens: TokenResponse | null = null;

  async function postForTokens(path: string, body: unknown): Promise<TokenResponse> {
    const endpoint = `${baseUrl}${path}`;
    const response = await fetchFunction(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const envelope = (await response.json()) as Envelope<TokenResponse>;

    if (!envelope.success) {
      throw new ServiceError(
        envelope.error.message,
        response.status,
        envelope.error.code,
        endpoint
      );
    }

    return envelope.data;
  }

  return {
    login: (credentials) => postForTokens('/auth/login', credentials),

    stageTokens: (tokens) => {
      stagedTokens = tokens;
    },

    requestToken: () => {
      const tokens = stagedTokens;
      stagedTokens = null;

      if (!tokens) {
        return Promise.reject(new ServiceError('Sign in required', 401, 'SESSION_REQUIRED', null));
      }

      return Promise.resolve(tokens);
    },

    refreshToken: (currentRefreshToken) =>
      postForTokens('/auth/refresh', { refreshToken: currentRefreshToken }),
  };
}
