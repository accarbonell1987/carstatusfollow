'use client';

import { CarIcon } from 'lucide-react';
import { useState } from 'react';

import { AppointmentsCard, PortalMessage, ShopContactCard, VehicleCard } from './components';
import { useAppointmentCalendar, usePortalAppointments } from './hooks';
import { APPOINTMENTS_SHOWN } from './portal.constants';
import type { PortalVehicle } from './portal.types';

import { usePortalSession } from '@/hooks/use-portal-session';

const isAtShop = (vehicle: PortalVehicle) =>
  vehicle.currentOrder !== null || vehicle.currentRepair !== null;

/** The customer's vehicles at the shop, each with its visit in progress. */
export function PortalHomePage() {
  const { overview } = usePortalSession();
  const firstName = overview.customer.name.split(' ')[0] ?? overview.customer.name;
  const appointments = usePortalAppointments();
  const calendar = useAppointmentCalendar();
  // One "now" per visit, so every row agrees on what can still be cancelled.
  const [now] = useState(() => new Date());
  const shown = appointments.appointments.slice(0, APPOINTMENTS_SHOWN);

  if (overview.vehicles.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <PortalMessage
          icon={CarIcon}
          illustration="vehicles"
          title={`Hola, ${firstName}`}
          description={`${overview.shop.name} todavía no tiene vehículos tuyos registrados.`}
        />
        <ShopContactCard shop={overview.shop} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Hola, {firstName}</h1>
        <p className="text-muted-foreground text-sm">
          Tus vehículos en {overview.shop.name}. Tocá uno para ver cómo va y qué se le hizo.
        </p>
      </div>
      {/* The ones at the shop first: they are what the customer came to see. */}
      {[...overview.vehicles]
        .sort((first, second) => Number(isAtShop(second)) - Number(isAtShop(first)))
        .map((vehicle) => (
          <VehicleCard key={vehicle.id} vehicle={vehicle} />
        ))}
      {shown.length > 0 ? (
        <AppointmentsCard
          title="Tus turnos"
          appointments={shown}
          now={now}
          showVehicle={overview.vehicles.length > 1}
          cancellingId={appointments.cancellingId}
          onCancel={(appointment) => {
            void appointments.cancel(appointment.id);
          }}
          downloadingId={calendar.downloadingId}
          onAddToCalendar={(appointment) => {
            void calendar.download(appointment);
          }}
        />
      ) : null}
      <p className="text-muted-foreground text-sm">Para pedir un turno, entrá a tu vehículo.</p>
      <ShopContactCard shop={overview.shop} />
    </div>
  );
}
