import { ChevronRightIcon, HammerIcon } from 'lucide-react';
import Link from 'next/link';

import { orderStatusScenes } from '../portal.constants';
import { formatDate, formatOdometer, type PortalVehicle } from '../portal.types';

import { OrderProgress } from './order-progress';

import {
  orderStatusLabels,
  orderStatusTones,
  repairStatusLabels,
  repairStatusTones,
  routes,
} from '@/shared';
import { PlateTag, StatusBadge, VehicleThumbnail } from '@/shared/components';

const describeName = (vehicle: PortalVehicle) =>
  `${vehicle.make} ${vehicle.model}${vehicle.year === null ? '' : ` ${String(vehicle.year)}`}`;

/**
 * One of the customer's vehicles. While it is at the shop it is a big card with its photo and
 * how the visit goes; otherwise a short row to open it.
 */
export function VehicleCard({ vehicle }: { vehicle: PortalVehicle }) {
  const { currentOrder, currentRepair } = vehicle;
  if (!currentOrder && !currentRepair) {
    return <VehicleRow vehicle={vehicle} />;
  }
  const scene = currentOrder ? orderStatusScenes[currentOrder.status] : undefined;
  const repairStep = currentRepair
    ? Math.min(currentRepair.progress.done + 1, currentRepair.progress.total)
    : 0;

  return (
    <Link
      href={routes.portalVehicle(vehicle.id)}
      className="bg-card hover:border-primary/50 focus-visible:ring-ring block overflow-hidden rounded-xl border transition-colors outline-none focus-visible:ring-2"
    >
      <div className="bg-muted relative aspect-[16/7]">
        {vehicle.coverPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed links from object storage
          <img src={vehicle.coverPhotoUrl} alt="" className="size-full object-cover" />
        ) : null}
        <span className="bg-background/90 absolute top-3 left-3 rounded-full">
          {currentOrder ? (
            <StatusBadge tone={orderStatusTones[currentOrder.status]}>
              {orderStatusLabels[currentOrder.status]}
            </StatusBadge>
          ) : currentRepair ? (
            <StatusBadge tone={repairStatusTones[currentRepair.status]}>
              {repairStatusLabels[currentRepair.status]}
            </StatusBadge>
          ) : null}
        </span>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <span className="text-lg font-semibold">{describeName(vehicle)}</span>
          {vehicle.plate ? <PlateTag plate={vehicle.plate} size="md" /> : null}
        </div>
        {currentOrder ? (
          <>
            <p className="text-muted-foreground text-sm">
              {scene ? `${scene.title} · ` : ''}desde el {formatDate(currentOrder.openedAt)}
            </p>
            <OrderProgress status={currentOrder.status} />
          </>
        ) : null}
        {currentRepair ? (
          <p className="flex items-center gap-2 border-t pt-3 text-sm">
            <HammerIcon className="text-muted-foreground size-4 shrink-0" aria-hidden />
            <span className="text-muted-foreground min-w-0 flex-1 truncate">
              {currentRepair.title}
              {currentRepair.status === 'on_hold'
                ? ' · pausada'
                : ` · etapa ${String(repairStep)} de ${String(currentRepair.progress.total)}`}
              {currentRepair.currentStageTitle && currentRepair.status !== 'on_hold'
                ? ` (${currentRepair.currentStageTitle})`
                : ''}
            </span>
            <span className="text-primary flex shrink-0 items-center font-medium">
              Ver
              <ChevronRightIcon className="size-4" />
            </span>
          </p>
        ) : (
          <p className="text-primary flex items-center justify-end border-t pt-3 text-sm font-medium">
            Ver cómo va
            <ChevronRightIcon className="size-4" />
          </p>
        )}
      </div>
    </Link>
  );
}

/** A vehicle with nothing going on: its photo, name and how far it has gone. */
function VehicleRow({ vehicle }: { vehicle: PortalVehicle }) {
  return (
    <Link
      href={routes.portalVehicle(vehicle.id)}
      className="bg-card hover:border-primary/50 focus-visible:ring-ring flex items-center gap-3 rounded-xl border p-3 transition-colors outline-none focus-visible:ring-2"
    >
      <VehicleThumbnail url={vehicle.coverPhotoUrl ?? undefined} size="lg" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="truncate font-semibold">{describeName(vehicle)}</span>
          {vehicle.plate ? <PlateTag plate={vehicle.plate} /> : null}
        </span>
        <span className="text-muted-foreground text-sm">
          {vehicle.currentOdometer > 0
            ? `${formatOdometer(vehicle.currentOdometer, vehicle.usageUnit)} · `
            : ''}
          Sin visitas en curso
        </span>
      </span>
      <ChevronRightIcon className="text-muted-foreground size-5 shrink-0" />
    </Link>
  );
}
