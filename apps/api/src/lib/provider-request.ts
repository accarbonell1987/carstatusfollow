import type { AppError } from '../errors.js';

/** A voice note of three minutes, or a summary read aloud, comes back in seconds. */
export const PROVIDER_TIMEOUT_MS = 60_000;

/** Tests pass their own; the API uses the global one. */
export type Fetch = typeof fetch;

export interface ProviderErrors {
  /** The key is wrong, revoked or without credit: the owner fixes it. */
  rejected: () => AppError;
  /** Anything else: worth trying again later. */
  failed: (reason: string) => AppError;
}

/**
 * Calls a voice provider with the shop's key and turns what goes wrong into what the shop can
 * act on. Details go to the log, never to the shop.
 */
export async function sendProviderRequest(
  fetchFn: Fetch,
  provider: string,
  url: string,
  init: RequestInit,
  isKeyProblem: (status: number, body: string) => boolean,
  errors: ProviderErrors
): Promise<Response> {
  let response: Response;
  try {
    response = await fetchFn(url, { ...init, signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS) });
  } catch (error) {
    console.error(`${provider} could not be reached:`, error);
    throw errors.failed(`${provider} could not be reached`);
  }
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    if (isKeyProblem(response.status, body)) {
      throw errors.rejected();
    }
    console.error(`${provider} answered ${String(response.status)}:`, body.slice(0, 500));
    throw errors.failed(`${provider} answered ${String(response.status)}`);
  }
  return response;
}
