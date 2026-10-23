import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { HistoryIcon } from 'lucide-react';
import Link from 'next/link';

import { routes } from '../routes';
import { usageUnitShortLabels, vehicleTypeLabels } from '../vehicles';

import { PlateTag } from './plate-tag';
import { VehicleThumbnail } from './vehicle-thumbnail';

import type { Vehicle } from '@/types/entities';

interface VehicleBriefCardProps {
  vehicle: { id: string; make: string; model: string; plate: string | null };
  /** The vehicle in full, for its type, year and color; null while it loads. */
  record: Vehicle | null;
  coverUrl?: string | undefined;
  /** The km to show; the vehicle's current km when left out. */
  km?: number | null | undefined;
  /** What the km are, as in "al entrar". */
  kmNote?: string | undefined;
}

const numberFormat = new Intl.NumberFormat('es-AR');

/** The vehicle an order or a repair is for: its photo, plate and how far it has gone. */
export function VehicleBriefCard({ vehicle, record, coverUrl, km, kmNote }: VehicleBriefCardProps) {
  const shownKm = km === undefined ? (record?.currentOdometer ?? null) : km;
  const name = `${vehicle.make} ${vehicle.model}${record?.year ? ` ${String(record.year)}` : ''}`;
  const meta = [
    record ? vehicleTypeLabels[record.type] : null,
    record?.color ?? null,
    shownKm === null
      ? null
      : `${numberFormat.format(shownKm)} ${record ? usageUnitShortLabels[record.usageUnit] : 'km'}${kmNote ? ` ${kmNote}` : ''}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Vehículo
        </CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href={routes.vehicleHistory(vehicle.id)}>
            <HistoryIcon />
            Historial
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="flex gap-3">
        <VehicleThumbnail url={coverUrl} size="lg" />
        <div className="flex min-w-0 flex-col items-start gap-1">
          <span className="font-semibold">{name}</span>
          {vehicle.plate ? <PlateTag plate={vehicle.plate} /> : null}
          {meta ? <span className="text-muted-foreground text-xs">{meta}</span> : null}
        </div>
      </CardContent>
    </Card>
  );
}
