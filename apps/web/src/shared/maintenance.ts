import type { MaintenanceRule } from '@/types/entities';

const numberFormat = new Intl.NumberFormat('es-AR');

/** "10.000" and "10000" are the same distance; anything else that is not a whole number is blank. */
export function parseWholeNumber(value: string): number | null {
  const digits = value.replace(/[.\s]/g, '');
  if (!/^\d+$/.test(digits)) {
    return null;
  }
  const parsed = Number(digits);
  return parsed > 0 ? parsed : null;
}

/** "Cada 10.000 km o 6 meses, lo que llegue primero". */
export function describeInterval(
  rule: Pick<MaintenanceRule, 'everyDistance' | 'everyMonths'>,
  distanceUnit = 'km'
): string {
  const parts: string[] = [];
  if (rule.everyDistance !== null) {
    parts.push(`${numberFormat.format(rule.everyDistance)} ${distanceUnit}`);
  }
  if (rule.everyMonths !== null) {
    parts.push(rule.everyMonths === 1 ? '1 mes' : `${String(rule.everyMonths)} meses`);
  }
  return `Cada ${parts.join(' o ')}`;
}
