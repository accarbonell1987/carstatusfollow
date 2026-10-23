import type { ServiceOrderItem } from '@/types/entities';

export interface OrderCostSplit {
  labor: number;
  parts: number;
  /** 0 to 1; both are 0 while the order has no items. */
  laborShare: number;
  partsShare: number;
}

/** What the order charges for work and for parts, and how the two share the bar. */
export function splitOrderCosts(
  items: Pick<ServiceOrderItem, 'kind' | 'lineTotal'>[]
): OrderCostSplit {
  const sum = (kind: ServiceOrderItem['kind']) =>
    items.filter((item) => item.kind === kind).reduce((total, item) => total + item.lineTotal, 0);
  const labor = sum('labor');
  const parts = sum('part');
  const whole = labor + parts;
  return {
    labor,
    parts,
    laborShare: whole > 0 ? labor / whole : 0,
    partsShare: whole > 0 ? parts / whole : 0,
  };
}
