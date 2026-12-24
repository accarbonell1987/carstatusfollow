/** The rules of the "Cambiar precios" form, apart from the screen so they can be tested. */
import type { PartPriceChangePreview, PartPriceChangeRequest } from '@/types/entities';

export type PriceDirection = 'raise' | 'lower';

export interface PriceChangeForm {
  direction: PriceDirection;
  /** As typed: "7,5". */
  percent: string;
  /** Null is every part. */
  brand: string | null;
}

export const EMPTY_PRICE_CHANGE_FORM: PriceChangeForm = {
  direction: 'raise',
  percent: '',
  brand: null,
};

/** What to ask the API, or what is wrong with the percentage. */
export function readPriceChange(
  form: PriceChangeForm
): { request: PartPriceChangeRequest } | { error: string } {
  // The field groups thousands with dots, so only the comma is a decimal mark.
  const percent = Number(form.percent.replace(/\./g, '').replace(',', '.'));
  if (!(percent > 0)) {
    return { error: 'Escribí un porcentaje mayor que 0.' };
  }
  if (form.direction === 'lower' && percent >= 100) {
    return { error: 'Para bajar, el porcentaje tiene que ser menor que 100.' };
  }
  if (percent > 1000) {
    return { error: 'Para subir, el porcentaje puede ser de hasta 1.000.' };
  }
  return {
    request: { percent: form.direction === 'lower' ? -percent : percent, brand: form.brand },
  };
}

const countParts = (count: number) => (count === 1 ? '1 repuesto' : `${String(count)} repuestos`);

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
