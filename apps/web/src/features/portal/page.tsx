'use client';

import { CarIcon } from 'lucide-react';

import { PortalMessage, VehicleCard } from './components';

import { usePortalSession } from '@/hooks/use-portal-session';

/** The customer's vehicles at the shop, each with its visit in progress. */
export function PortalHomePage() {
  const { overview } = usePortalSession();
  const firstName = overview.customer.name.split(' ')[0] ?? overview.customer.name;

  if (overview.vehicles.length === 0) {
    return (
      <PortalMessage
        icon={CarIcon}
        title={`Hola, ${firstName}`}
        description={`${overview.shop.name} todavía no tiene vehículos tuyos registrados.`}
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Hola, {firstName}</h1>
        <p className="text-muted-foreground text-sm">
          Tus vehículos en {overview.shop.name}: cómo van y qué se les hizo.
        </p>
      </div>
      {overview.vehicles.map((vehicle) => (
        <VehicleCard key={vehicle.id} vehicle={vehicle} />
      ))}
    </>
  );
}
