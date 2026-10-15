import { Button } from '@core/ui';
import { HistoryIcon, XIcon } from 'lucide-react';
import Link from 'next/link';

import { describeVehicle, type ServiceOrderSummary } from '../service-orders.types';

import { routes } from '@/shared';

interface OrderHistoryBannerProps {
  kind: 'vehicle' | 'customer';
  /** Any order in the history; every one shares the vehicle or customer, so it names it. */
  sample: ServiceOrderSummary | undefined;
}

/** Says whose history the list shows and how to go back to every order. */
export function OrderHistoryBanner({ kind, sample }: OrderHistoryBannerProps) {
  const subject = sample
    ? kind === 'vehicle'
      ? describeVehicle(sample.vehicle)
      : sample.customer.name
    : kind === 'vehicle'
      ? 'este vehículo'
      : 'este cliente';

  return (
    <div className="bg-primary/5 flex items-center justify-between gap-4 border-b px-4 py-2 text-sm">
      <span className="flex items-center gap-2">
        <HistoryIcon className="text-primary h-4 w-4" />
        Historial de <strong>{subject}</strong>
      </span>
      <Button variant="ghost" size="sm" asChild>
        <Link href={routes.serviceOrders}>
          <XIcon />
          Ver todas las órdenes
        </Link>
      </Button>
    </div>
  );
}
