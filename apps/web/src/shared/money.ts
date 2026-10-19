const formatters = new Map<string, Intl.NumberFormat>();

/**
 * How each currency is written after the amount. The shops are in Paraguay, where prices
 * read "10.000 Gs", so the symbol goes last instead of Intl's "PYG 10.000" or "Gs. 10.000".
 */
const currencySymbols: Record<string, string> = {
  PYG: 'Gs',
  ARS: '$',
  USD: 'US$',
  BRL: 'R$',
  EUR: '€',
};

function getFormatter(currency: string): Intl.NumberFormat {
  let formatter = formatters.get(currency);
  if (!formatter) {
    // The currency's own decimals: none for guaraníes, two for pesos.
    const { minimumFractionDigits, maximumFractionDigits } = new Intl.NumberFormat('es-PY', {
      style: 'currency',
      currency,
    }).resolvedOptions();
    // es-AR groups four-digit amounts too ("1.000"); es-PY does not in every browser.
    formatter = new Intl.NumberFormat('es-AR', { minimumFractionDigits, maximumFractionDigits });
    formatters.set(currency, formatter);
  }
  return formatter;
}

/** The symbol the shop writes after a price: "Gs", "$", or the code when there is none. */
export function getCurrencySymbol(currency: string): string {
  return currencySymbols[currency] ?? currency;
}

/** A price in the shop's currency, as people in the shop write it ("10.000 Gs", "15.000,50 $"). */
export function formatMoney(amount: number, currency: string): string {
  return `${getFormatter(currency).format(amount)} ${getCurrencySymbol(currency)}`;
}

/** Digits after the comma in the currency: 0 for guaraníes, 2 for pesos. */
export function getCurrencyDecimals(currency: string): number {
  return getFormatter(currency).resolvedOptions().maximumFractionDigits ?? 0;
}

/**
 * What a price input holds, as a number, read the way it is written in Paraguay and Argentina:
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
