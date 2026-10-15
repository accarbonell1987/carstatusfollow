import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { HistoryIcon } from 'lucide-react';
import Link from 'next/link';

import { usageUnitShortLabels, vehicleTypeLabels } from '../vehicles.constants';
import type { Vehicle } from '../vehicles.types';

const numberFormat = new Intl.NumberFormat('es-AR');

interface VehicleSummaryCardProps {
  vehicle: Vehicle;
  /** Where its service orders are listed. */
  historyHref: string;
}

/** What identifies the vehicle and who owns it. */
export function VehicleSummaryCard({ vehicle, historyHref }: VehicleSummaryCardProps) {
  const facts = [
    { label: 'Patente', value: vehicle.plate ?? 'Sin patente' },
    { label: 'Tipo', value: vehicleTypeLabels[vehicle.type] },
    {
      label: 'Dueño',
      value: vehicle.customer.phone
        ? `${vehicle.customer.name} · ${vehicle.customer.phone}`
        : vehicle.customer.name,
    },
    {
      label: 'Uso actual',
      value: `${numberFormat.format(vehicle.currentOdometer)} ${usageUnitShortLabels[vehicle.usageUnit]}`,
    },
    ...(vehicle.color ? [{ label: 'Color', value: vehicle.color }] : []),
    ...(vehicle.vin ? [{ label: 'VIN', value: vehicle.vin }] : []),
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-2xl">
          {vehicle.make} {vehicle.model}
          {vehicle.year === null ? '' : ` ${String(vehicle.year)}`}
        </CardTitle>
        <Button variant="outline" size="sm" asChild>
          <Link href={historyHref}>
            <HistoryIcon />
            Ver órdenes
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-muted-foreground text-xs">{fact.label}</dt>
              <dd className="font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>
        {vehicle.notes ? <p className="text-muted-foreground text-sm">{vehicle.notes}</p> : null}
      </CardContent>
    </Card>
  );
}
