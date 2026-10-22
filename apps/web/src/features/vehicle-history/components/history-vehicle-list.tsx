import { Card, CardContent } from '@core/ui';
import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';

import type { Vehicle } from '../vehicle-history.types';

import { routes, usageUnitShortLabels, vehicleTypeLabels } from '@/shared';

const numberFormat = new Intl.NumberFormat('es-AR');

interface HistoryVehicleListProps {
  vehicles: Vehicle[];
  isLoading: boolean;
}

/** The vehicles found, each one opening its history. */
export function HistoryVehicleList({ vehicles, isLoading }: HistoryVehicleListProps) {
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
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">
                    {vehicle.make} {vehicle.model}
                    {vehicle.year === null ? '' : ` ${String(vehicle.year)}`}
                    {vehicle.plate ? ` · ${vehicle.plate}` : ''}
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
