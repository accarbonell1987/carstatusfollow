/** The rules of the "Cambiar precios" form, apart from the screen so they can be tested. */
import { ServiceError } from '@core/core/errors';

import type { PartPriceChangePreview, PartPriceChangeRequest } from '@/types/entities';

export type PriceDirection = 'raise' | 'lower';

export interface PriceChangeForm {
  direction: PriceDirection;
  /** As typed: "7,5" or "7.5". */
  percent: string;
  /** Null is every part. */
  brand: string | null;
}

export const EMPTY_PRICE_CHANGE_FORM: PriceChangeForm = {
  direction: 'raise',
  percent: '',
  brand: null,
};

/** What was sent to apply and what it showed, so its outcome can still be asked for later. */
export interface PreviewedPriceChange {
  form: PriceChangeForm;
  request: PartPriceChangeRequest;
  preview: PartPriceChangePreview;
}

/** What is known of an apply whose answer never came. */
export type PriceChangeOutcome = 'unknown' | 'notSaved';

// One mark, dot or comma, is always the decimals. Three digits after it ("1.000") could be
// thousands, so it is refused: a guess here changes every price.
const PERCENT_PATTERN = /^(?:\d+|\d*[.,]\d{1,2})$/;

/** What to ask the API, or what is wrong with the percentage. */
export function readPriceChange(
  form: PriceChangeForm
): { request: PartPriceChangeRequest } | { error: string } {
  const typed = form.percent.trim();
  if (typed !== '' && !PERCENT_PATTERN.test(typed)) {
    return {
      error:
        'No entendemos ese porcentaje. Escribí solo el número, sin separar los miles y con dos decimales como mucho: 7,5 o 1000.',
    };
  }
  const percent = Number(typed.replace(',', '.'));
  if (!(percent > 0)) {
    return { error: 'Escribí un porcentaje mayor que 0.' };
  }
  if (form.direction === 'lower' && percent >= 100) {
    return { error: 'Para bajar, el porcentaje tiene que ser menor que 100.' };
  }
  if (percent > 1000) {
    return { error: 'Para subir, el porcentaje puede ser de hasta 1000.' };
  }
  return {
    request: { percent: form.direction === 'lower' ? -percent : percent, brand: form.brand },
  };
}

const countParts = (count: number) => (count === 1 ? '1 repuesto' : `${String(count)} repuestos`);

/** The percentage as it was understood, before anything is applied. */
export function describePriceChangeRequest({ percent, brand }: PartPriceChangeRequest): string {
  const amount = String(Math.abs(percent)).replace('.', ',');
  return `${percent > 0 ? 'Subir' : 'Bajar'} ${amount} % ${
    brand === null ? 'a todos los repuestos' : `a los repuestos ${brand}`
  }`;
}

export function describePriceChange({ total, changed, unpriced }: PartPriceChangePreview): string {
  const sentences = [
    changed === 0
      ? 'Ningún precio cambia.'
      : `${changed === 1 ? 'Cambia' : 'Cambian'} ${countParts(changed)} de ${String(total)}.`,
  ];
  if (unpriced > 0) {
    sentences.push(
      `${countParts(unpriced)} sin precio ${unpriced === 1 ? 'sigue' : 'siguen'} en 0.`
    );
  }
  const unchanged = total - changed - unpriced;
  if (unchanged > 0) {
    sentences.push(
      `${countParts(unchanged)} ${unchanged === 1 ? 'queda' : 'quedan'} igual por el redondeo.`
    );
  }
  return sentences.join(' ');
}

export function describePriceChangeResult(changed: number): string {
  return changed === 1
    ? 'Cambió el precio de 1 repuesto.'
    : `Cambió el precio de ${countParts(changed)}.`;
}

export function describeRepeatedPriceChange(changed: number): string {
  return `Ese cambio ya se había guardado (${countParts(changed)}). No se aplicó de nuevo.`;
}

/**
 * Whether an apply that failed may have been saved anyway. Only a refusal from the API rules it
 * out; a 401 does not, since the client answers it when the retry with a new token is cut.
 */
export function isOutcomeUnknown(error: unknown): boolean {
  return !(error instanceof ServiceError && error.isClientError && !error.isUnauthorized);
}
