'use client';

import { Card, CardContent } from '@core/ui';
import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';

import type { Vehicle } from '../vehicle-history.types';

import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { routes, usageUnitShortLabels, vehicleTypeLabels } from '@/shared';
import { PlateTag, VehicleThumbnail } from '@/shared/components';

const numberFormat = new Intl.NumberFormat('es-AR');

interface HistoryVehicleListProps {
  vehicles: Vehicle[];
  isLoading: boolean;
}

/** The vehicles found, each one opening its history. */
export function HistoryVehicleList({ vehicles, isLoading }: HistoryVehicleListProps) {
  const covers = useVehicleCovers(vehicles.map((vehicle) => vehicle.id));

  if (vehicles.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        {isLoading ? 'Buscando…' : 'No hay vehículos con esos datos.'}
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {vehicles.map((vehicle) => (
        <li key={vehicle.id}>
          <Card className="hover:bg-muted/50 py-0 transition-colors">
            <CardContent className="p-0">
              <Link
                href={routes.vehicleHistory(vehicle.id)}
                className="flex items-center gap-3 p-2 pr-4"
              >
                <VehicleThumbnail url={covers[vehicle.id]} size="md" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium">
                      {vehicle.make} {vehicle.model}
                      {vehicle.year === null ? '' : ` ${String(vehicle.year)}`}
                    </span>
                    {vehicle.plate ? <PlateTag plate={vehicle.plate} /> : null}
                  </span>
                  <span className="text-muted-foreground truncate text-sm">
                    {vehicleTypeLabels[vehicle.type]} · {vehicle.customer.name} ·{' '}
                    {numberFormat.format(vehicle.currentOdometer)}{' '}
                    {usageUnitShortLabels[vehicle.usageUnit]}
                  </span>
                </div>
                <ChevronRightIcon className="text-muted-foreground shrink-0" />
              </Link>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
