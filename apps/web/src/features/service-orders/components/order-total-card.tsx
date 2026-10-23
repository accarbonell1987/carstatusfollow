import { Button, Card, CardContent } from '@core/ui';

import { splitStatusActions } from '../order-status-flow';
import type { ServiceOrder } from '../service-orders.types';

import { formatMoney } from '@/shared';

interface OrderTotalCardProps {
  order: Pick<ServiceOrder, 'status' | 'subtotal' | 'tax' | 'total'>;
  currency: string;
  isSaving: boolean;
  onChange: (status: ServiceOrder['status']) => void;
}

/** The side rail's first card: what the order adds up to and the step that moves it on. */
export function OrderTotalCard({ order, currency, isSaving, onChange }: OrderTotalCardProps) {
  const { primary } = splitStatusActions(order.status);

  return (
    <Card className="bg-muted/50">
      <CardContent className="flex flex-col gap-4 pt-6">
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground text-sm">Total</span>
          <span className="text-3xl font-semibold tracking-tight">
            {formatMoney(order.total, currency)}
          </span>
        </div>
        <dl className="text-muted-foreground grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
          <dt>Subtotal</dt>
          <dd className="text-foreground text-right">{formatMoney(order.subtotal, currency)}</dd>
          <dt>Impuestos</dt>
          <dd className="text-foreground text-right">{formatMoney(order.tax, currency)}</dd>
        </dl>
        {primary ? (
          <Button
            disabled={isSaving}
            onClick={() => {
              onChange(primary.status);
            }}
          >
            {primary.label}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
