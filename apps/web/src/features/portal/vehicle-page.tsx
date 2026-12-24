'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ArrowLeftIcon, CalendarPlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import {
  AppointmentsCard,
  OrderCard,
  OtherVehiclesCard,
  PortalActionBar,
  PortalHistoryCard,
  RepairCard,
  RequestAppointmentDialog,
  ShopContactCard,
  ShopWhatsAppButton,
  UpcomingServicesCard,
  VehicleHeroCard,
  VisitDialog,
  type AppointmentFormData,
} from './components';
import {
  useAppointmentCalendar,
  usePortalAppointments,
  usePortalOrderPhotos,
  usePortalVehicle,
  usePortalVehiclePhotos,
} from './hooks';
import {
  buildPortalKmRuler,
  describePortalVisit,
  toPortalVisits,
  type PortalVisit,
} from './portal-history';
import { APPOINTMENTS_SHOWN } from './portal.constants';
import {
  shopWhatsAppLink,
  splitOrders,
  splitRepairs,
  stageLabelsOf,
  type PortalOrder,
  type PortalUpcomingService,
  type Photo,
} from './portal.types';

import { usePortalSession } from '@/hooks/use-portal-session';
import { routes, todayCalendarDate } from '@/shared';
import { PhotoViewerDialog } from '@/shared/components';

/**
 * One vehicle, in order of what matters: what is going on now (the visit and any long repair),
 * then what was done before along the odometer. Beside it on a wide screen, below it on a
 * phone: the next services, the appointments, the shop and the customer's other vehicles.
 */
export function PortalVehiclePage() {
  const { id } = useParams<{ id: string }>();
  const { overview } = usePortalSession();
  const { detail, loadError } = usePortalVehicle(id);
  const orderPhotos = usePortalOrderPhotos();
  const vehiclePhotos = usePortalVehiclePhotos(id);
  const [viewedPhoto, setViewedPhoto] = useState<Photo | null>(null);
  const [isShowingAllPhotos, setIsShowingAllPhotos] = useState(false);
  const [openVisit, setOpenVisit] = useState<PortalVisit | null>(null);
  const appointments = usePortalAppointments();
  const calendar = useAppointmentCalendar();
  // One "now" per visit, so every row agrees on what can still be cancelled.
  const [now] = useState(() => new Date());
  // Which service the visit is for; undefined while the dialog is closed.
  const [requestFor, setRequestFor] = useState<PortalUpcomingService | null | undefined>(undefined);
  // A fresh form each time the dialog opens.
  const [requestCount, setRequestCount] = useState(0);
  const [isRequestDone, setIsRequestDone] = useState(false);
  const currentOrderId = detail?.vehicle.currentOrder?.id ?? null;
  const loadOrderPhotos = orderPhotos.load;

  // The visit in progress shows its photos straight away: they are how the shop shows the work.
  useEffect(() => {
    if (currentOrderId) {
      void loadOrderPhotos(currentOrderId);
    }
  }, [currentOrderId, loadOrderPhotos]);

  const backLink = (
    <Button variant="ghost" asChild className="self-start">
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
  const currency = overview.shop.currency;
  const { current, past } = splitOrders(detail.orders, currentOrderId);
  const repairs = splitRepairs(detail.repairs);
  const stageLabels = stageLabelsOf(detail.repairs);
  const visits = toPortalVisits(past, repairs.finished);
  const ruler = buildPortalKmRuler(visits, vehicle.currentOdometer, detail.upcoming);
  const today = todayCalendarDate(now);
  const whatsAppHref = shopWhatsAppLink(overview.shop.phone, overview.customer.name, vehicle);
  const canRequest = appointments.earliestDate !== null && appointments.latestDate !== null;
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
      currency={currency}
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

  return (
    <div className="flex flex-col gap-4 pb-20 lg:pb-0">
      {backLink}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          <VehicleHeroCard
            vehicle={vehicle}
            photos={vehiclePhotos.photos}
            isShowingAll={isShowingAllPhotos}
            onShowAll={() => {
              setIsShowingAllPhotos(true);
            }}
            onOpen={setViewedPhoto}
            actions={
              <>
                <ShopWhatsAppButton href={whatsAppHref} label="WhatsApp" />
                {canRequest ? (
                  <Button
                    onClick={() => {
                      openRequest(null);
                    }}
                  >
                    <CalendarPlusIcon />
                    Pedir turno
                  </Button>
                ) : null}
              </>
            }
          />
          {current ? renderOrder(current, true) : null}
          {repairs.open.map((repair) => (
            <RepairCard key={repair.id} repair={repair} currency={currency} today={today} />
          ))}
          <PortalHistoryCard
            visits={visits}
            ruler={ruler}
            currency={currency}
            usageUnit={vehicle.usageUnit}
            onOpen={setOpenVisit}
          />
        </div>
        <aside className="flex flex-col gap-4">
          <UpcomingServicesCard
            services={detail.upcoming}
            usageUnit={vehicle.usageUnit}
            onRequest={openRequest}
          />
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
              downloadingId={calendar.downloadingId}
              onAddToCalendar={(appointment) => {
                void calendar.download(appointment);
              }}
            />
          ) : null}
          <ShopContactCard shop={overview.shop} whatsAppHref={whatsAppHref} />
          <OtherVehiclesCard
            vehicles={overview.vehicles.filter((other) => other.id !== vehicle.id)}
          />
        </aside>
      </div>
      <PortalActionBar
        whatsAppHref={whatsAppHref}
        onRequestAppointment={
          canRequest
            ? () => {
                openRequest(null);
              }
            : undefined
        }
      />
      <VisitDialog
        title={openVisit ? describePortalVisit(openVisit) : null}
        onClose={() => {
          setOpenVisit(null);
        }}
      >
        {openVisit?.kind === 'order' ? renderOrder(openVisit.order, false) : null}
        {openVisit?.kind === 'repair' ? (
          <RepairCard repair={openVisit.repair} currency={currency} today={today} />
        ) : null}
      </VisitDialog>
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
    </div>
  );
}
