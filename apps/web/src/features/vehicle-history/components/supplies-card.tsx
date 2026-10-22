import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';

import type { SupplyUse } from '../vehicle-history.types';

import { formatMoney } from '@/shared';

const quantityFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

interface SuppliesCardProps {
  supplies: SupplyUse[];
  currency: string;
}

/** The parts the vehicle used over its finished visits, most used first. */
export function SuppliesCard({ supplies, currency }: SuppliesCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Repuestos e insumos</CardTitle>
        <CardDescription>Lo que se le puso en las órdenes terminadas, sumado.</CardDescription>
      </CardHeader>
      <CardContent>
        {supplies.length === 0 ? (
          <p className="text-muted-foreground text-sm">Todavía no se le cargaron repuestos.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {supplies.map((supply) => (
              <li
                key={supply.partId ?? supply.description}
                className="flex flex-wrap justify-between gap-x-4"
              >
                <span>
                  <span className="font-medium">{supply.description}</span>:{' '}
                  {quantityFormat.format(supply.quantity)} en{' '}
                  {supply.orderCount === 1 ? '1 orden' : `${String(supply.orderCount)} órdenes`}
                </span>
                <span className="text-muted-foreground">{formatMoney(supply.spent, currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
