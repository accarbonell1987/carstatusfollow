import type { OrderCostSplit } from '../order-costs';

import { formatMoney } from '@/shared';

interface CostSplitBarProps {
  split: OrderCostSplit;
  currency: string;
}

/** Work against parts as one bar: the same colour at two strengths, so nothing else competes. */
export function CostSplitBar({ split, currency }: CostSplitBarProps) {
  if (split.labor + split.parts === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="bg-muted flex h-2 overflow-hidden rounded-full" aria-hidden>
        <span className="bg-primary" style={{ width: `${String(split.laborShare * 100)}%` }} />
        <span className="bg-primary/35" style={{ width: `${String(split.partsShare * 100)}%` }} />
      </div>
      <dl className="text-muted-foreground flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex items-center gap-2">
          <span className="bg-primary size-2 rounded-full" aria-hidden />
          <dt>Mano de obra</dt>
          <dd className="text-foreground font-medium">{formatMoney(split.labor, currency)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-primary/35 size-2 rounded-full" aria-hidden />
          <dt>Repuestos</dt>
          <dd className="text-foreground font-medium">{formatMoney(split.parts, currency)}</dd>
        </div>
      </dl>
    </div>
  );
}
