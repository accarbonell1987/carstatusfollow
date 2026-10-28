'use client';

import { ClipboardPenIcon } from 'lucide-react';
import { Suspense, useState } from 'react';

import {
  ReceptionAssistantNotes,
  ReceptionBoxes,
  ReceptionCustomerCard,
  ReceptionPhotosCard,
  ReceptionPreviewCard,
  ReceptionStoryCard,
  ReceptionSummaryCard,
  ReceptionVehicleCard,
} from './components';
import { useNewReception } from './hooks';
import {
  describeArrivalForCustomer,
  describeEstimate,
  describeReceptionKind,
  MAX_RECEPTION_PHOTOS,
  summarizeReceptionForm,
} from './reception';
import { describeVehicle, validateOpenOrderForm } from './service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePermissions } from '@/hooks/use-permissions';
import { useSearchOptions } from '@/hooks/use-search-options';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useSubmitAttempt } from '@/shared';
import { PhotoZoneSheet, SearchPicker } from '@/shared/components';
import type { Vehicle } from '@/types/entities';

const toVehicleOption = (vehicle: Vehicle) => ({
  id: vehicle.id,
  label: describeVehicle(vehicle),
  detail: vehicle.customer.name,
});

/** Suspense: the screen reads the vehicle it opens with from the URL. */
export function NewReceptionPage() {
  return (
    <Suspense>
      <NewReception />
    </Suspense>
  );
}

/**
 * Nueva recepción: the middle column holds only what is checked at the counter, box by box;
 * the right one who and what comes in, the summary and what opens. On a phone the vehicle and
 * the customer go first and what opens goes last.
 */
function NewReception() {
  const reception = useNewReception();
  const { canConfigureShop } = usePermissions();
  const { profile } = useStaffSession();
  const { vehicles } = useDomainServices();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const vehicleOptions = useSearchOptions(vehicles, toVehicleOption, isPickerOpen);
  const { form, setForm, vehicle, customer, isSaving } = reception;
  const isBusy = isSaving || reception.isDrafting;
  const templateName = form.draft?.proposal.repairTemplate?.name ?? null;
  const { errors, submit } = useSubmitAttempt(true, validateOpenOrderForm(form));
  const attemptSubmit = () => {
    const container = document.getElementById('reception-fields');
    if (container) {
      submit(
        container,
        () => {
          void reception.submit();
        },
        {
          vehicle: 'reception-vehicle',
          odometerIn: 'reception-odometer',
        }
      );
    }
  };

  return (
    <div className="container mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 lg:py-8">
      <div className="flex flex-col gap-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ClipboardPenIcon className="text-primary size-6" />
          Nueva recepción
        </h1>
        <p className="text-muted-foreground text-sm">
          Lo que se revisa en el mostrador. Al final elegís si abre una orden o una reparación.
        </p>
      </div>

      <div
        id="reception-fields"
        className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-6"
      >
        <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-1">
          <ReceptionVehicleCard
            vehicle={vehicle}
            coverUrl={reception.coverUrl}
            isPicked={form.vehicle !== null}
            isDisabled={isBusy}
            onChange={() => {
              setForm({ ...form, vehicle: null });
              setIsPickerOpen(true);
            }}
            error={errors.vehicle}
            picker={
              <SearchPicker
                id="reception-vehicle"
                selected={form.vehicle}
                options={vehicleOptions.options}
                search={vehicleOptions.search}
                isOpen={isPickerOpen}
                isLoading={vehicleOptions.isLoading}
                placeholder="Elegí un vehículo"
                searchPlaceholder="Buscar por patente, marca o dueño"
                emptyMessage="No hay vehículos con ese dato."
                onOpenChange={setIsPickerOpen}
                onSearchChange={vehicleOptions.setSearch}
                onSelect={(picked) => {
                  setForm({ ...form, vehicle: picked });
                  setIsPickerOpen(false);
                }}
              />
            }
          />
          <ReceptionCustomerCard
            customer={customer}
            message={
              customer && vehicle
                ? describeArrivalForCustomer(customer.name, vehicle, profile.shop.name)
                : ''
            }
          />
        </div>

        <main className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <ReceptionStoryCard
            story={reception.story}
            isConfigured={reception.isAssistantConfigured}
            canConfigure={canConfigureShop}
            photoCount={reception.photos.length}
            canAddPhotos={reception.photos.length < MAX_RECEPTION_PHOTOS}
            isDrafting={reception.isDrafting}
            canDraft={reception.canDraft}
            onStoryChange={reception.setStory}
            onAddPhotos={(files) => {
              void reception.addPhotos(files);
            }}
            onComplete={() => {
              void reception.completeWithAssistant();
            }}
          />
          {form.draft ? (
            <ReceptionAssistantNotes
              proposal={form.draft.proposal}
              hasVehicle={form.vehicle !== null}
              answers={reception.answers}
              isDrafting={reception.isDrafting}
              onAnswerChange={reception.setAnswer}
              onComplete={() => {
                void reception.completeWithAnswers();
              }}
            />
          ) : null}
          <ReceptionBoxes
            form={form}
            odometerError={errors.odometerIn}
            lastOdometer={vehicle?.currentOdometer ?? null}
            vehicleType={vehicle?.type ?? null}
            isDisabled={isBusy}
            onChange={setForm}
          />
          <ReceptionPhotosCard
            photos={reception.photos}
            maxPhotos={MAX_RECEPTION_PHOTOS}
            isDisabled={isBusy || reception.isAddingPhotos}
            onAdd={(files) => {
              void reception.addPhotos(files);
            }}
            onRemove={reception.removePhoto}
          />
        </main>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-start-2">
          <ReceptionSummaryCard rows={summarizeReceptionForm(form, reception.photos.length)} />
          <ReceptionPreviewCard
            kind={reception.kind}
            suggestedKind={reception.suggestedKind}
            canOpenRepairs={reception.canOpenRepairs}
            kindDescription={describeReceptionKind(
              reception.kind,
              reception.suggestedKind,
              templateName
            )}
            draft={form.draft}
            currency={profile.shop.currency}
            estimate={describeEstimate(form.draft, profile.shop.currency)}
            notifyCustomer={reception.notifyCustomer}
            canNotify={customer === null || (customer.notifyOptIn && customer.email !== null)}
            isSaving={isSaving}
            canSubmit={reception.canSubmit}
            onKindChange={reception.chooseKind}
            onDraftChange={(draft) => {
              setForm({ ...form, draft });
            }}
            onNotifyChange={reception.setNotifyCustomer}
            onSubmit={attemptSubmit}
          />
        </aside>
      </div>
      <PhotoZoneSheet
        photos={reception.stagedPhotos}
        vehicleType={vehicle?.type}
        confirmLabel="Agregar"
        onConfirm={reception.confirmStagedPhotos}
        onCancel={reception.cancelStagedPhotos}
      />
    </div>
  );
}
