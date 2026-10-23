import { Button, Card, CardContent } from '@core/ui';
import { CarIcon, ClipboardPlusIcon, FileDownIcon, QrCodeIcon } from 'lucide-react';
import Link from 'next/link';

import type { Vehicle } from '../vehicle-history.types';

import {
  orderStatusLabels,
  orderStatusTones,
  routes,
  usageUnitShortLabels,
  vehicleTypeLabels,
} from '@/shared';
import { InitialsAvatar, StatusBadge, VehicleThumbnail } from '@/shared/components';

const numberFormat = new Intl.NumberFormat('es-AR');
const monthFormat = new Intl.DateTimeFormat('es-AR', { month: 'short', year: 'numeric' });

interface HistoryVehicleHeaderProps {
  vehicle: Vehicle;
  coverUrl: string | undefined;
  visitCount: number;
  firstVisitAt: string | null;
  /** The lowest reading the shop wrote down, to tell how far it went with the shop. */
  firstKm: number | null;
  isDownloadingPdf: boolean;
  isDownloadingSticker: boolean;
  onDownloadPdf: () => void;
  /** Missing without the portal in the plan. */
  onDownloadSticker?: (() => void) | undefined;
  canStartReception: boolean;
}

/** Whose vehicle this is, how long it has come to the shop, and what to do with it. */
export function HistoryVehicleHeader({
  vehicle,
  coverUrl,
  visitCount,
  firstVisitAt,
  firstKm,
  isDownloadingPdf,
  isDownloadingSticker,
  onDownloadPdf,
  onDownloadSticker,
  canStartReception,
}: HistoryVehicleHeaderProps) {
  const unit = usageUnitShortLabels[vehicle.usageUnit];
  const openOrder = vehicle.activity.openOrder;
  const facts = [
    vehicleTypeLabels[vehicle.type],
    vehicle.color,
    `${numberFormat.format(vehicle.currentOdometer)} ${unit}`,
  ].filter(Boolean);
  const withUs = [
    visitCount === 1 ? '1 visita' : `${String(visitCount)} visitas`,
    firstVisitAt ? `desde ${monthFormat.format(new Date(firstVisitAt))}` : null,
  ]
    .filter(Boolean)
    .join(' ');
  const kmWithUs =
    firstKm !== null && vehicle.currentOdometer > firstKm
      ? `${numberFormat.format(vehicle.currentOdometer - firstKm)} ${unit} con nosotros`
      : null;

  return (
    <Card>
      <CardContent className="flex flex-wrap items-start gap-4">
        <VehicleThumbnail url={coverUrl} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              {vehicle.make} {vehicle.model}
              {vehicle.year === null ? '' : ` ${String(vehicle.year)}`}
            </h1>
            {vehicle.plate ? (
              <span className="bg-muted rounded-md px-2 py-0.5 font-mono text-sm">
                {vehicle.plate}
              </span>
            ) : null}
            {openOrder ? (
              <Link href={routes.serviceOrder(openOrder.id)}>
                <StatusBadge tone={orderStatusTones[openOrder.status]}>
                  {orderStatusLabels[openOrder.status]} · Orden #{openOrder.number}
                </StatusBadge>
              </Link>
            ) : null}
          </div>
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="text-foreground flex items-center gap-2 font-medium">
              <InitialsAvatar name={vehicle.customer.name} size="sm" />
              {vehicle.customer.name}
            </span>
            <span>{facts.join(' · ')}</span>
          </div>
          <p className="text-muted-foreground text-sm">
            {[withUs, kmWithUs].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button variant="outline" asChild>
            <Link href={routes.vehicle(vehicle.id)}>
              <CarIcon />
              Ficha
            </Link>
          </Button>
          <Button variant="outline" disabled={isDownloadingPdf} onClick={onDownloadPdf}>
            <FileDownIcon />
            PDF
          </Button>
          {onDownloadSticker ? (
            <Button variant="outline" disabled={isDownloadingSticker} onClick={onDownloadSticker}>
              <QrCodeIcon />
              Etiqueta QR
            </Button>
          ) : null}
          {canStartReception ? (
            <Button asChild>
              <Link href={routes.newReceptionFor(vehicle.id)}>
                <ClipboardPlusIcon />
                Nueva recepción
              </Link>
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
