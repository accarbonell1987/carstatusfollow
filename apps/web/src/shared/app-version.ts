/**
 * The deployed version (YYYY.MM.DD.N+sha7), inlined at build time from the image's APP_VERSION
 * build arg (apps/web/Dockerfile). Anything not built by a deploy says 'dev'.
 */
export function getAppVersion(value: string | undefined): string {
  return value === undefined || value.trim() === '' ? 'dev' : value.trim();
}

// Read with a literal key, so Next.js can replace it in the browser bundle.
export const appVersion = getAppVersion(process.env['NEXT_PUBLIC_APP_VERSION']);
