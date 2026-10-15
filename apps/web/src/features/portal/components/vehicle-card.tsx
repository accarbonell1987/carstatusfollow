import { Card, CardContent } from '@core/ui';
import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';

import { formatDate, formatOdometer, type PortalVehicle } from '../portal.types';

import { OrderProgress } from './order-progress';

import { routes } from '@/shared';

/** One of the customer's vehicles, with its visit in progress if there is one. */
export function VehicleCard({ vehicle }: { vehicle: PortalVehicle }) {
  const { currentOrder } = vehicle;

  return (
    <Link href={routes.portalVehicle(vehicle.id)} className="block">
      <Card className="hover:border-primary/50 transition-colors">
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-semibold">
                {vehicle.make} {vehicle.model}
                {vehicle.year === null ? '' : ` ${String(vehicle.year)}`}
              </span>
              <span className="text-muted-foreground text-sm">
                {[
                  vehicle.plate,
                  vehicle.currentOdometer > 0
                    ? formatOdometer(vehicle.currentOdometer, vehicle.usageUnit)
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
            <ChevronRightIcon className="text-muted-foreground h-5 w-5 shrink-0" />
          </div>
          {currentOrder ? (
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground text-xs">
                En el taller desde el {formatDate(currentOrder.openedAt)}
              </span>
              <OrderProgress status={currentOrder.status} />
            </div>
          ) : (
            <span className="text-muted-foreground text-sm">Sin visitas en curso.</span>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
