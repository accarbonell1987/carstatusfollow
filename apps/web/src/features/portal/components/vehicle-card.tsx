import { Card, CardContent } from '@core/ui';
import { ChevronRightIcon, HammerIcon } from 'lucide-react';
import Link from 'next/link';

import { formatDate, formatOdometer, type PortalVehicle } from '../portal.types';

import { OrderProgress } from './order-progress';

import { repairStatusLabels, routes } from '@/shared';
import { RepairProgress } from '@/shared/components';

/** One of the customer's vehicles, with its repair or visit in progress if there is one. */
export function VehicleCard({ vehicle }: { vehicle: PortalVehicle }) {
  const { currentOrder, currentRepair } = vehicle;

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
          {currentRepair ? (
            <div className="flex flex-col gap-2 rounded-md border p-3">
              <span className="flex items-center gap-2 text-sm font-medium">
                <HammerIcon className="text-primary h-4 w-4 shrink-0" />
                <span className="truncate">{currentRepair.title}</span>
              </span>
              <RepairProgress progress={currentRepair.progress} />
              <span className="text-muted-foreground text-xs">
                {currentRepair.status === 'on_hold'
                  ? repairStatusLabels.on_hold
                  : currentRepair.currentStageTitle
                    ? `Ahora: ${currentRepair.currentStageTitle}`
                    : repairStatusLabels[currentRepair.status]}
              </span>
            </div>
          ) : null}
          {currentOrder ? (
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground text-xs">
                En el taller desde el {formatDate(currentOrder.openedAt)}
              </span>
              <OrderProgress status={currentOrder.status} />
            </div>
          ) : currentRepair ? null : (
            <span className="text-muted-foreground text-sm">Sin visitas en curso.</span>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
