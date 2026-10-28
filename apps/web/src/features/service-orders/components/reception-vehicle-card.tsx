import { Button, Card, CardContent, CardHeader, CardTitle, FieldError, FieldLabel } from '@core/ui';
import { HistoryIcon, RefreshCwIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { routes, vehicleTypeLabels } from '@/shared';
import { VehicleThumbnail } from '@/shared/components';
import type { Vehicle } from '@/types/entities';

interface ReceptionVehicleCardProps {
  /** Null until one is picked, or while it loads. */
  vehicle: Vehicle | null;
  coverUrl: string | null;
  /** The search to pick one, built by the page; shown while there is none. */
  picker: ReactNode;
  isPicked: boolean;
  isDisabled: boolean;
  error?: string | undefined;
  onChange: () => void;
}

const kmFormat = new Intl.NumberFormat('es-AR');

/** The vehicle that comes in: its photo, plate and odometer, or the search to pick it. */
export function ReceptionVehicleCard({
  vehicle,
  coverUrl,
  picker,
  isPicked,
  isDisabled,
  error,
  onChange,
}: ReceptionVehicleCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          <FieldLabel htmlFor="reception-vehicle" required>
            Vehículo
          </FieldLabel>
        </CardTitle>
        {vehicle ? (
          <div className="flex gap-1">
            <Button variant="ghost" asChild>
              <Link href={routes.vehicleHistory(vehicle.id)}>
                <HistoryIcon />
                Historial
              </Link>
            </Button>
            <Button variant="ghost" disabled={isDisabled} onClick={onChange}>
              <RefreshCwIcon />
              Cambiar
            </Button>
          </div>
        ) : null}
      </CardHeader>
      <CardContent>
        {isPicked && vehicle ? (
          <div className="flex gap-3">
            <VehicleThumbnail url={coverUrl} size="lg" />
            <div className="flex min-w-0 flex-col gap-1">
              <span className="font-semibold">
                {vehicle.make} {vehicle.model}
                {vehicle.year ? ` ${String(vehicle.year)}` : ''}
              </span>
              {vehicle.plate ? (
                <span className="self-start rounded border-2 px-2 py-0.5 font-mono text-xs font-bold tracking-widest">
                  {vehicle.plate}
                </span>
              ) : null}
              <span className="text-muted-foreground text-xs">
                {[
                  vehicleTypeLabels[vehicle.type],
                  vehicle.color,
                  `${kmFormat.format(vehicle.currentOdometer)} km`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          </div>
        ) : isPicked ? (
          <p className="text-muted-foreground text-sm">Cargando…</p>
        ) : (
          <div className="flex flex-col gap-2">
            <div
              className={error ? '[&_button]:border-destructive [&_input]:border-destructive' : ''}
            >
              {picker}
            </div>
            <FieldError>{error}</FieldError>
            <p className="text-muted-foreground text-xs">
              Si no está cargado, tocá{' '}
              <Link href={routes.vehicles} className="underline">
                Vehículo nuevo
              </Link>
              .
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
