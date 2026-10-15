import { formatMoney } from '@/shared';

interface CatalogPriceProps {
  amount: number;
  currency: string;
}

/**
 * A reference price in the catalog. 0 means nobody set it yet (the suggested catalog loads
 * that way), so it stands out as "Sin precio" instead of reading like a free job.
 */
export function CatalogPrice({ amount, currency }: CatalogPriceProps) {
  if (amount === 0) {
    // The warning colour goes on the border only: as text it would not reach 4.5:1.
    return (
      <span className="border-warning rounded-md border px-2 py-0.5 text-xs font-medium">
        Sin precio
      </span>
    );
  }
  return <>{formatMoney(amount, currency)}</>;
}
