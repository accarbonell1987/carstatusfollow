import { Card, CardContent } from '@core/ui';
import { ChevronRightIcon, HammerIcon } from 'lucide-react';
import Link from 'next/link';

import { orderStatusScenes } from '../portal.constants';
import { formatDate, formatOdometer, type PortalVehicle } from '../portal.types';


import { OrderProgress } from './order-progress';

import { repairStatusLabels, routes } from '@/shared';
import { RepairProgress, Scene } from '@/shared/components';

/** One of the customer's vehicles, with its repair or visit in progress if there is one. */
export function VehicleCard({ vehicle }: { vehicle: PortalVehicle }) {
  const { currentOrder, currentRepair } = vehicle;
  const scene = currentOrder ? orderStatusScenes[currentOrder.status] : undefined;

  return (
    <Link href={routes.portalVehicle(vehicle.id)} className="block">
      <Card className="hover:border-primary/50 transition-colors">
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex items-start gap-3">
            {vehicle.coverPhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed links from object storage
              <img
                src={vehicle.coverPhotoUrl}
                alt=""
                className="bg-muted aspect-[4/3] w-28 shrink-0 rounded-md object-cover sm:w-36"
              />
            ) : null}
            <div className="flex min-w-0 flex-1 flex-col">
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
              <div className="flex items-center gap-3">
                {scene ? (
                  <Scene
                    illustration={scene.illustration}
                    isLooping={scene.isLooping}
                    className="h-12 w-16"
                  />
                ) : null}
                <div className="flex min-w-0 flex-col">
                  {scene ? <span className="text-sm font-medium">{scene.title}</span> : null}
                  <span className="text-muted-foreground text-xs">
                    En el taller desde el {formatDate(currentOrder.openedAt)}
                  </span>
                </div>
              </div>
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
