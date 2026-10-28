'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import {
  ExcludeServiceDialog,
  MaintenancePlanCard,
  VehicleRepairsCard,
  VehicleServiceDialog,
  VehicleSummaryCard,
} from './components';
import { useVehicle, useVehicleMaintenancePlan, useVehiclePhotos } from './hooks';
import { servicesToAdd } from './maintenance-plan';
import { describeVehicleName } from './vehicle-list';
import {
  MIN_VEHICLE_PHOTOS,
  RECENT_REPAIRS_SHOWN,
  usageUnitShortLabels,
} from './vehicles.constants';

import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { useVehicleRepairJobs } from '@/hooks/use-repair-links';
import { routes, todayCalendarDate } from '@/shared';
import { PhotosCard, PhotoViewerDialog } from '@/shared/components';
import type { Photo } from '@/types/entities';

/** One vehicle: what it is, who owns it, its maintenance plan, its long repairs and its photos. */
export function VehiclePage() {
  const { id } = useParams<{ id: string }>();
  const { vehicle, loadError } = useVehicle(id);
  const photos = useVehiclePhotos(id);
  const repairs = useVehicleRepairJobs(id, RECENT_REPAIRS_SHOWN);
  const { canWriteRecords } = usePermissions();
  const { hasRepairs, hasMaintenance } = usePlan();
  const maintenancePlan = useVehicleMaintenancePlan(hasMaintenance ? id : null);
  const [viewedPhoto, setViewedPhoto] = useState<Photo | null>(null);

  const backLink = (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link href={routes.vehicles}>
        <ArrowLeftIcon />
        Vehículos
      </Link>
    </Button>
  );

  if (loadError) {
    return (
      <div className="container mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8">
        {backLink}
        <Alert variant="destructive">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!vehicle) {
    return null;
  }

  const vehicleName = vehicle.plate
    ? `${describeVehicleName(vehicle)} · ${vehicle.plate}`
    : describeVehicleName(vehicle);
  const distanceUnit = usageUnitShortLabels[vehicle.usageUnit];

  // The API refuses to remove the last photo; the button is not offered for it either.
  const canRemovePhoto = canWriteRecords && photos.photos.length > MIN_VEHICLE_PHOTOS;

  return (
    <div className="container mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      {backLink}
      <VehicleSummaryCard vehicle={vehicle} historyHref={routes.vehicleHistory(vehicle.id)} />
      {hasMaintenance ? (
        <MaintenancePlanCard
          plan={maintenancePlan.plan}
          isLoading={maintenancePlan.isLoading}
          loadError={maintenancePlan.loadError}
          distanceUnit={distanceUnit}
          canEdit={canWriteRecords}
          isBusy={maintenancePlan.isSaving}
          onAdd={maintenancePlan.openAdd}
          onOpenRow={maintenancePlan.openRow}
          onExclude={maintenancePlan.openExclude}
          onRestore={(serviceTypeId) => {
            void maintenancePlan.restore(serviceTypeId);
          }}
        />
      ) : null}
      {hasRepairs ? (
        <VehicleRepairsCard
          jobs={repairs.jobs}
          total={repairs.total}
          isLoading={repairs.isLoading}
          newRepairHref={canWriteRecords ? routes.newVehicleRepairJob(vehicle.id) : undefined}
          allRepairsHref={routes.vehicleRepairJobs(vehicle.id)}
        />
      ) : null}
      <PhotosCard
        photos={photos.photos}
        loadError={photos.loadError}
        pendingUploads={photos.pendingUploads}
        emptyMessage="Este vehículo se cargó antes de que las fotos fueran obligatorias. Sacale una ahora."
        description="Siempre queda al menos una foto: para cambiar la última, primero agregá otra."
        onAdd={(files) => {
          void photos.upload(files);
        }}
        onOpen={setViewedPhoto}
      />
      <PhotoViewerDialog
        photo={viewedPhoto}
        fallbackTitle="Foto del vehículo"
        canRemove={canRemovePhoto}
        isRemoving={photos.removingId !== null}
        onRemove={(photo) => {
          void photos.remove(photo).then((isRemoved) => {
            if (isRemoved) {
              setViewedPhoto(null);
            }
          });
        }}
        onClose={() => {
          setViewedPhoto(null);
        }}
        onSetCover={
          canWriteRecords
            ? (photo) => {
                void photos.setCover(photo).then((isSet) => {
                  if (isSet) {
                    setViewedPhoto(null);
                  }
                });
              }
            : undefined
        }
        isSettingCover={photos.isSettingCover}
      />
      <VehicleServiceDialog
        mode={maintenancePlan.dialog?.mode ?? null}
        item={maintenancePlan.dialog?.item ?? null}
        vehicleName={vehicleName}
        distanceUnit={distanceUnit}
        serviceTypes={
          maintenancePlan.plan
            ? servicesToAdd(maintenancePlan.serviceTypeOptions, maintenancePlan.plan)
            : []
        }
        formData={maintenancePlan.formData}
        today={todayCalendarDate(new Date())}
        isSaving={maintenancePlan.isSaving}
        onFormChange={maintenancePlan.setFormData}
        onSubmit={() => {
          void maintenancePlan.save();
        }}
        onClose={maintenancePlan.closeDialogs}
      />
      <ExcludeServiceDialog
        item={maintenancePlan.excluding}
        vehicleName={vehicleName}
        isBusy={maintenancePlan.isSaving}
        onConfirm={() => {
          void maintenancePlan.exclude();
        }}
        onClose={maintenancePlan.closeDialogs}
      />
    </div>
  );
}
