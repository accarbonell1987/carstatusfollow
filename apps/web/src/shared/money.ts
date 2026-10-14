const formatters = new Map<string, Intl.NumberFormat>();

/** A price in the shop's currency, as people in the shop write it ("$ 15.000,50"). */
export function formatMoney(amount: number, currency: string): string {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat('es-AR', { style: 'currency', currency });
    formatters.set(currency, formatter);
  }
  return formatter.format(amount);
}

/**
 * What a price input holds, as a number, read the way it is written in Argentina:
 * "15.000,50", "15000,50", "15.000" and "15000.5" all work. Blank is 0. Returns null when
 * the text is not a price, so the form can block saving.
 */
export function parseMoneyInput(text: string): number | null {
  const trimmed = text.trim();
  const isThousandsOnly = /^\d{1,3}(\.\d{3})+$/.test(trimmed);
  const normalized =
    trimmed.includes(',') || isThousandsOnly
      ? trimmed.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
      : trimmed;
  if (normalized === '') {
    return 0;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }
  return Number(normalized);
}
