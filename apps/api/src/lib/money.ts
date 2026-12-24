/**
 * Prices as the shop writes them, for mails and printed documents: the amount with "." for
 * thousands and "," for decimals, then the symbol ("10.000 Gs", "15.000,50 $"). The web app
 * writes them the same way in its own shared/money.ts.
 */

const currencySymbols: Record<string, string> = {
  PYG: 'Gs',
  ARS: '$',
  USD: 'US$',
  BRL: 'R$',
  EUR: '€',
};

const formatters = new Map<string, Intl.NumberFormat>();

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

/** Digits after the comma in the currency: 0 for guaraníes, 2 for pesos. */
export function getCurrencyDecimals(currency: string): number {
  return getFormatter(currency).resolvedOptions().maximumFractionDigits ?? 0;
}

export function formatMoney(amount: number, currency: string): string {
  return `${getFormatter(currency).format(amount)} ${currencySymbols[currency] ?? currency}`;
}
