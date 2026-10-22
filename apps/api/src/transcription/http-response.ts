import { TranscriptionFailedError, TranscriptionKeyRejectedError } from '../errors.js';
import { sendProviderRequest, type Fetch } from '../lib/provider-request.js';

export type { Fetch } from '../lib/provider-request.js';

/** Sends a transcription and reads its JSON, failing with the TRANSCRIPTION_* errors. */
export async function sendTranscription(
  fetchFn: Fetch,
  provider: string,
  url: string,
  init: RequestInit,
  isKeyProblem: (status: number, body: string) => boolean
): Promise<unknown> {
  const response = await sendProviderRequest(fetchFn, provider, url, init, isKeyProblem, {
    rejected: () => new TranscriptionKeyRejectedError(),
    failed: (reason) => new TranscriptionFailedError(reason),
  });
  return response.json();
}
