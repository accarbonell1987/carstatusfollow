import { TranscriptionFailedError, TranscriptionKeyRejectedError } from '../errors.js';

/** A voice note of three minutes comes back in seconds; a minute means the provider is stuck. */
export const TRANSCRIPTION_TIMEOUT_MS = 60_000;

/** Tests pass their own; the API uses the global one. */
export type Fetch = typeof fetch;

/**
 * Sends the request and turns what goes wrong into what the shop can act on: a key the
 * provider rejects (wrong, revoked, no credit) or a failure worth trying again.
 */
export async function sendTranscription(
  fetchFn: Fetch,
  provider: string,
  url: string,
  init: RequestInit,
  isKeyProblem: (status: number, body: string) => boolean
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchFn(url, {
      ...init,
      signal: AbortSignal.timeout(TRANSCRIPTION_TIMEOUT_MS),
    });
  } catch (error) {
    console.error(`${provider} could not be reached:`, error);
    throw new TranscriptionFailedError(`${provider} could not be reached`);
  }
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    if (isKeyProblem(response.status, body)) {
      throw new TranscriptionKeyRejectedError();
    }
    console.error(`${provider} answered ${String(response.status)}:`, body.slice(0, 500));
    throw new TranscriptionFailedError(`${provider} answered ${String(response.status)}`);
  }
  return response.json();
}
