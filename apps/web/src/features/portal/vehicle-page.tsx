'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { OrderCard, UpcomingServicesCard } from './components';
import { usePortalOrderPhotos, usePortalVehicle } from './hooks';
import {
  formatOdometer,
  splitOrders,
  type PortalOrder,
  type ServiceOrderPhoto,
} from './portal.types';

import { usePortalSession } from '@/hooks/use-portal-session';
import { routes } from '@/shared';
import { PhotoViewerDialog } from '@/shared/components';

/** One vehicle: the visit in progress, the services coming up and what was done before. */
export function PortalVehiclePage() {
  const { id } = useParams<{ id: string }>();
  const { overview } = usePortalSession();
  const { detail, loadError } = usePortalVehicle(id);
  const orderPhotos = usePortalOrderPhotos();
  const [viewedPhoto, setViewedPhoto] = useState<ServiceOrderPhoto | null>(null);

  const backLink = (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link href={routes.portal}>
        <ArrowLeftIcon />
        Mis vehículos
      </Link>
    </Button>
  );

  if (loadError) {
    return (
      <>
        {backLink}
        <Alert variant="destructive">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      </>
    );
  }

  if (!detail) {
    return null;
  }

  const { vehicle } = detail;
  const { current, past } = splitOrders(detail.orders, vehicle.currentOrder?.id ?? null);

  const renderOrder = (order: PortalOrder, isCurrent: boolean) => (
    <OrderCard
      key={order.id}
      order={order}
      currency={overview.shop.currency}
      usageUnit={vehicle.usageUnit}
      isCurrent={isCurrent}
      photos={orderPhotos.photosOf(order.id)}
      onShowPhotos={() => {
        void orderPhotos.load(order.id);
      }}
      onOpenPhoto={setViewedPhoto}
    />
  );

  return (
    <>
      {backLink}
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">
          {vehicle.make} {vehicle.model}
        </h1>
        <p className="text-muted-foreground text-sm">
          {[
            vehicle.plate,
            vehicle.year === null ? null : String(vehicle.year),
            vehicle.currentOdometer > 0
              ? formatOdometer(vehicle.currentOdometer, vehicle.usageUnit)
              : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      {current ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">En el taller ahora</h2>
          {renderOrder(current, true)}
        </section>
      ) : null}
      <UpcomingServicesCard services={detail.upcoming} usageUnit={vehicle.usageUnit} />
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">Historial</h2>
        {past.length === 0 ? (
          <p className="text-muted-foreground text-sm">Todavía no hay visitas terminadas.</p>
        ) : (
          past.map((order) => renderOrder(order, false))
        )}
      </section>
      <PhotoViewerDialog
        photo={viewedPhoto}
        canRemove={false}
        isRemoving={false}
        onRemove={() => undefined}
        onClose={() => {
          setViewedPhoto(null);
        }}
      />
    </>
  );
}
