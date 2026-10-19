/**
 * Thousands dots while a number is typed: "1500000" shows as "1.500.000", the way the shop
 * reads prices and kilometers. A comma starts the decimals when `maxDecimals` allows them;
 * any dot the person types is taken as a thousands dot and dropped, since the field adds its
 * own. The result still reads with `parseMoneyInput` and `parseOdometer`.
 */
export function formatNumberTyping(text: string, maxDecimals: number): string {
  const commaAt = text.indexOf(',');
  const hasComma = commaAt !== -1;
  // Without decimals the cents of a pasted "15.000,50" are dropped, never glued to the amount.
  const integerText = hasComma ? text.slice(0, commaAt) : text;
  const integerDigits = integerText.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const grouped = integerDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (!hasComma || maxDecimals === 0) {
    return grouped;
  }
  const decimals = text
    .slice(commaAt + 1)
    .replace(/\D/g, '')
    .slice(0, maxDecimals);
  return `${grouped === '' ? '0' : grouped},${decimals}`;
}

/** How many digits and commas come before `position`: what the caret keeps across a reformat. */
export function countKeptCharacters(text: string, position: number): number {
  return text.slice(0, position).replace(/[^\d,]/g, '').length;
}

/** Where the caret goes in the reformatted text so it stays after the same digit. */
export function findCaretPosition(formatted: string, keptCharacters: number): number {
  if (keptCharacters === 0) {
    return 0;
  }
  let seen = 0;
  for (let index = 0; index < formatted.length; index += 1) {
    if (/[\d,]/.test(formatted.charAt(index))) {
      seen += 1;
      if (seen === keptCharacters) {
        return index + 1;
      }
    }
  }
  return formatted.length;
}
