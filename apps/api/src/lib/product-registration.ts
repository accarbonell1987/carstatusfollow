/**
 * Sends CarStatus's manifest (domain/product-manifest.ts) to the core-platform IAM, at
 * `PUT /internal/products/{id}/manifest`, on boot. In the background: the API serves
 * whether or not it lands, because what it registers only changes with a deploy and the
 * previous registration stays in place meanwhile.
 */
import { getInternalTokenHeaders } from './internal-token.js';

// api-iam may still be starting when this API boots.
const RETRY_DELAYS_MS = [2_000, 5_000, 15_000, 30_000, 60_000];

interface Manifest {
  id: string;
}

export async function registerProduct({
  iamUrl,
  manifest,
  webUrl,
  delaysMs = RETRY_DELAYS_MS,
  sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  log = console,
}: {
  iamUrl: string;
  manifest: Manifest;
  /** Where the hub opens the web app. */
  webUrl: string;
  delaysMs?: readonly number[] | undefined;
  sleep?: ((ms: number) => Promise<void>) | undefined;
  log?: Pick<Console, 'info' | 'error'> | undefined;
}): Promise<boolean> {
  const url = new URL(`/internal/products/${encodeURIComponent(manifest.id)}/manifest`, iamUrl);
  const body = JSON.stringify({ ...manifest, webUrl });

  for (let attempt = 0; ; attempt += 1) {
    const result = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getInternalTokenHeaders() },
      body,
    }).then(
      async (response) => ({
        status: response.status,
        detail: response.ok ? '' : await response.text(),
      }),
      (error: unknown) => ({ status: undefined, detail: String(error) })
    );
    if (result.status !== undefined && result.status < 300) {
      log.info(`[product] registered '${manifest.id}' with the IAM`);
      return true;
    }
    const delay = delaysMs[attempt];
    // A 4xx is the manifest's fault: retrying sends the same rejected body.
    const isRejected = result.status !== undefined && result.status >= 400 && result.status < 500;
    if (delay === undefined || isRejected) {
      log.error(
        `[product] could not register '${manifest.id}' with the IAM (${String(result.status ?? 'unreachable')}): ${result.detail}`
      );
      return false;
    }
    await sleep(delay);
  }
}
