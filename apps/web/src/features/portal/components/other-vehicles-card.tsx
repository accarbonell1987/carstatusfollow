import { Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';

import type { PortalVehicle } from '../portal.types';

import { OrderStatusBadge } from './order-status-badge';

import { routes } from '@/shared';
import { VehicleThumbnail } from '@/shared/components';

interface OtherVehiclesCardProps {
  vehicles: PortalVehicle[];
}

/** The customer's other vehicles at the shop, one tap away. Nothing when there are none. */
export function OtherVehiclesCard({ vehicles }: OtherVehiclesCardProps) {
  if (vehicles.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-muted-foreground text-sm">Tus otros vehículos</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {vehicles.map((vehicle) => (
            <li key={vehicle.id}>
              <Link
                href={routes.portalVehicle(vehicle.id)}
                className="hover:bg-muted/50 flex items-center gap-3 rounded-md py-2"
              >
                <VehicleThumbnail url={vehicle.coverPhotoUrl} />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-sm font-semibold">
                    {vehicle.make} {vehicle.model}
                  </span>
                  {vehicle.currentOrder ? (
                    <OrderStatusBadge status={vehicle.currentOrder.status} />
                  ) : (
                    <span className="text-muted-foreground text-xs">Sin trabajos en curso</span>
                  )}
                </span>
                <ChevronRightIcon className="text-muted-foreground size-4 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
