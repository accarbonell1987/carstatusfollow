/** "45.200" or "45200" → 45200; blank → null; anything else → undefined (invalid). */
export function parseOdometer(text: string): number | null | undefined {
  const digits = text.trim().replace(/\./g, '');
  if (digits === '') {
    return null;
  }
  return /^\d{1,8}$/.test(digits) ? Number(digits) : undefined;
}
