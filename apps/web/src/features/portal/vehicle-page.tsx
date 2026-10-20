'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  AlertDescription,
  Button,
} from '@core/ui';
import { ArrowLeftIcon, CalendarPlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import {
  AppointmentsCard,
  OrderCard,
  RepairCard,
  RequestAppointmentDialog,
  ShopContactCard,
  UpcomingServicesCard,
  VehicleHeroCard,
  type AppointmentFormData,
} from './components';
import {
  usePortalAppointments,
  usePortalOrderPhotos,
  usePortalVehicle,
  usePortalVehiclePhotos,
} from './hooks';
import { APPOINTMENTS_SHOWN } from './portal.constants';
import {
  splitOrders,
  splitRepairs,
  stageLabelsOf,
  type PortalOrder,
  type PortalRepair,
  type PortalUpcomingService,
  type Photo,
} from './portal.types';

import { usePortalSession } from '@/hooks/use-portal-session';
import { routes, todayCalendarDate } from '@/shared';
import { EmptyState, PhotoViewerDialog } from '@/shared/components';

/**
 * One vehicle: the repair or visit in progress, the services coming up and what was done
 * before.
 */
export function PortalVehiclePage() {
  const { id } = useParams<{ id: string }>();
  const { overview } = usePortalSession();
  const { detail, loadError } = usePortalVehicle(id);
  const orderPhotos = usePortalOrderPhotos();
  const vehiclePhotos = usePortalVehiclePhotos(id);
  const [viewedPhoto, setViewedPhoto] = useState<Photo | null>(null);
  const [isShowingAllPhotos, setIsShowingAllPhotos] = useState(false);
  const appointments = usePortalAppointments();
  // One "now" per visit, so every row agrees on what can still be cancelled.
  const [now] = useState(() => new Date());
  // Which service the visit is for; undefined while the dialog is closed.
  const [requestFor, setRequestFor] = useState<PortalUpcomingService | null | undefined>(undefined);
  // A fresh form each time the dialog opens.
  const [requestCount, setRequestCount] = useState(0);
  const [isRequestDone, setIsRequestDone] = useState(false);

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
  const repairs = splitRepairs(detail.repairs);
  const stageLabels = stageLabelsOf(detail.repairs);
  const repairCount = repairs.open.length + repairs.finished.length;
  const orderCount = past.length + (current ? 1 : 0);
  const openSections = [
    ...(repairs.open.length > 0 ? ['repairs'] : []),
    ...(current ? ['orders'] : []),
  ];
  const today = todayCalendarDate(now);
  const vehicleAppointments = appointments.appointments
    .filter((appointment) => appointment.vehicle.id === vehicle.id)
    .slice(0, APPOINTMENTS_SHOWN);

  const openRequest = (service: PortalUpcomingService | null) => {
    appointments.clearRequestError();
    setRequestCount((count) => count + 1);
    setIsRequestDone(false);
    setRequestFor(service);
  };

  const submitRequest = (form: AppointmentFormData) => {
    void appointments
      .request({
        vehicleId: vehicle.id,
        serviceTypeId: requestFor?.serviceType.id ?? null,
        reason: form.reason.trim() === '' ? null : form.reason.trim(),
        preferredDate: form.preferredDate,
        preferredSlot: form.preferredSlot,
      })
      .then((isRequested) => {
        if (isRequested) {
          setIsRequestDone(true);
        }
      });
  };

  const renderOrder = (order: PortalOrder, isCurrent: boolean) => (
    <OrderCard
      key={order.id}
      order={order}
      currency={overview.shop.currency}
      usageUnit={vehicle.usageUnit}
      isCurrent={isCurrent}
      stageLabel={stageLabels.get(order.id)}
      photos={orderPhotos.photosOf(order.id)}
      onShowPhotos={() => {
        void orderPhotos.load(order.id);
      }}
      onOpenPhoto={setViewedPhoto}
    />
  );

  const renderRepair = (repair: PortalRepair) => (
    <RepairCard key={repair.id} repair={repair} currency={overview.shop.currency} today={today} />
  );

  return (
    <>
      {backLink}
      <VehicleHeroCard
        vehicle={vehicle}
        photos={vehiclePhotos.photos}
        isShowingAll={isShowingAllPhotos}
        onShowAll={() => {
          setIsShowingAllPhotos(true);
        }}
        onOpen={setViewedPhoto}
      />
      {appointments.earliestDate ? (
        <Button
          className="self-start"
          onClick={() => {
            openRequest(null);
          }}
        >
          <CalendarPlusIcon />
          Pedir turno
        </Button>
      ) : null}
      {vehicleAppointments.length > 0 ? (
        <AppointmentsCard
          title="Tus turnos"
          appointments={vehicleAppointments}
          now={now}
          showVehicle={false}
          cancellingId={appointments.cancellingId}
          onCancel={(appointment) => {
            void appointments.cancel(appointment.id);
          }}
        />
      ) : null}
      {/* Repairs and visits fold away; what is going on now starts open. */}
      <Accordion type="multiple" defaultValue={openSections} className="flex flex-col gap-2">
        {repairCount > 0 ? (
          <AccordionItem value="repairs" className="bg-card rounded-xl border px-4">
            <AccordionTrigger className="text-base font-semibold hover:no-underline">
              Reparaciones ({repairCount})
            </AccordionTrigger>
            <AccordionContent className="flex flex-col gap-3">
              {repairs.open.length > 0 ? (
                <section className="flex flex-col gap-2">
                  <h2 className="text-sm font-semibold">
                    {repairs.open.length === 1 ? 'Tu reparación' : 'Tus reparaciones'}
                  </h2>
                  {repairs.open.map(renderRepair)}
                </section>
              ) : null}
              {repairs.finished.length > 0 ? (
                <section className="flex flex-col gap-2">
                  <h2 className="text-sm font-semibold">Terminadas</h2>
                  {repairs.finished.map(renderRepair)}
                </section>
              ) : null}
            </AccordionContent>
          </AccordionItem>
        ) : null}
        <AccordionItem value="orders" className="bg-card rounded-xl border px-4">
          <AccordionTrigger className="text-base font-semibold hover:no-underline">
            Órdenes ({orderCount})
          </AccordionTrigger>
          <AccordionContent className="flex flex-col gap-3">
            {current ? (
              <section className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold">En el taller ahora</h2>
                {renderOrder(current, true)}
              </section>
            ) : null}
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold">Historial</h2>
              {past.length === 0 ? (
                <EmptyState illustration="car-ready" title="Todavía no hay visitas terminadas" />
              ) : (
                past.map((order) => renderOrder(order, false))
              )}
            </section>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <UpcomingServicesCard
        services={detail.upcoming}
        usageUnit={vehicle.usageUnit}
        onRequest={openRequest}
      />
      <ShopContactCard shop={overview.shop} />
      {appointments.earliestDate && appointments.latestDate ? (
        <RequestAppointmentDialog
          key={requestCount}
          target={
            requestFor === undefined
              ? null
              : {
                  vehicleName: `${vehicle.make} ${vehicle.model}`,
                  serviceName: requestFor?.serviceType.name ?? null,
                }
          }
          shopName={overview.shop.name}
          isDone={isRequestDone}
          earliestDate={appointments.earliestDate}
          latestDate={appointments.latestDate}
          isSubmitting={appointments.isRequesting}
          errorMessage={appointments.requestError}
          onSubmit={submitRequest}
          onClose={() => {
            setRequestFor(undefined);
          }}
        />
      ) : null}
      <PhotoViewerDialog
        photo={viewedPhoto}
        fallbackTitle="Foto"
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
