import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { HistoryIcon } from 'lucide-react';
import Link from 'next/link';

import type { ServiceOrder } from '../service-orders.types';

import { routes, vehicleTypeLabels } from '@/shared';
import { PlateTag, VehicleThumbnail } from '@/shared/components';
import type { Vehicle } from '@/types/entities';

interface OrderVehicleCardProps {
  vehicle: ServiceOrder['vehicle'];
  /** The vehicle in full, for its type, year and color; null while it loads. */
  record: Vehicle | null;
  coverUrl?: string | undefined;
  odometerIn: number | null;
}

const numberFormat = new Intl.NumberFormat('es-AR');

/** The vehicle the order is for: its photo, plate and how far it had gone when it came in. */
export function OrderVehicleCard({ vehicle, record, coverUrl, odometerIn }: OrderVehicleCardProps) {
  const name = `${vehicle.make} ${vehicle.model}${record?.year ? ` ${String(record.year)}` : ''}`;
  const meta = [
    record ? vehicleTypeLabels[record.type] : null,
    record?.color ?? null,
    odometerIn === null ? null : `${numberFormat.format(odometerIn)} km al entrar`,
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
