/**
 * The API address the browser calls. The local Docker builds the web once with
 * "http://{host}:3011/api", so the page reaches the API on whatever address it was opened
 * with: localhost on the computer, its LAN address on a phone. Without {host} the address is
 * used as is (production builds with "/api").
 */
export function resolveApiUrl(configured: string, hostname: string | undefined): string {
  return configured.replace('{host}', hostname ?? 'localhost');
}
