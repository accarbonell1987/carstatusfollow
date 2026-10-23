import { Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import Link from 'next/link';

import type { ServiceOrder } from '../service-orders.types';

import { routes } from '@/shared';

interface OrderVehicleCardProps {
  vehicle: ServiceOrder['vehicle'];
  odometerIn: number | null;
}

const numberFormat = new Intl.NumberFormat('es-AR');

/** The vehicle the order is for, its plate shown the way it reads on the car. */
export function OrderVehicleCard({ vehicle, odometerIn }: OrderVehicleCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Vehículo</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          {vehicle.plate ? (
            <span className="bg-background rounded-md border-2 px-2.5 py-1 font-mono text-sm font-semibold tracking-widest">
              {vehicle.plate}
            </span>
          ) : null}
          <span className="font-medium">
            {vehicle.make} {vehicle.model}
          </span>
        </div>
        {odometerIn === null ? null : (
          <p className="text-muted-foreground text-sm">
            {numberFormat.format(odometerIn)} km al ingresar
          </p>
        )}
        <Link
          href={routes.vehicleHistory(vehicle.id)}
          className="text-primary text-sm font-medium hover:underline"
        >
          Ver historial del vehículo →
        </Link>
      </CardContent>
    </Card>
  );
}
