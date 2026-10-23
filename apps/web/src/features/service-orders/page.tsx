'use client';

import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui';
import { ClipboardListIcon, SparklesIcon } from 'lucide-react';
import { Suspense, useState } from 'react';

import {
  IntakeAssistantDialog,
  OpenOrderDialog,
  OrderDraftReview,
  OrderHistoryBanner,
  OrdersViewSwitch,
  ServiceOrdersTable,
} from './components';
import { useIntakeAssistant, useIntakeRequest, useServiceOrders } from './hooks';
import { ALL_STATUSES, statusLabels, statusOrder } from './service-orders.constants';
import type { ServiceOrderStatus } from './service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useHistoryDownload } from '@/hooks/use-history-download';
import { usePermissions } from '@/hooks/use-permissions';
import { useSearchOptions } from '@/hooks/use-search-options';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { CrudPageLayout, Pagination, SearchInput, SearchPicker } from '@/shared/components';
import type { Vehicle } from '@/types/entities';

const toVehicleOption = (vehicle: Vehicle) => ({
  id: vehicle.id,
  label: `${vehicle.make} ${vehicle.model}${vehicle.plate ? ` · ${vehicle.plate}` : ''}`,
  detail: vehicle.customer.name,
});

/** Suspense: the list reads its history filter and the reception request from the URL. */
export function ServiceOrdersPage() {
  return (
    <Suspense>
      <ServiceOrdersList />
    </Suspense>
  );
}

function ServiceOrdersList() {
  const { state, loadError, actions, save, isSaving, status, changeStatusFilter, party } =
    useServiceOrders();
  const { canWriteRecords, canConfigureShop } = usePermissions();
  const history = useHistoryDownload();
  const { profile } = useStaffSession();
  const { vehicles } = useDomainServices();
  const [isVehiclePickerOpen, setIsVehiclePickerOpen] = useState(false);
  const vehicleOptions = useSearchOptions(vehicles, toVehicleOption, isVehiclePickerOpen);
  const covers = useVehicleCovers(state.items.map((order) => order.vehicle.id));
  const intakeAssistant = useIntakeAssistant((form) => {
    actions.openCreate();
    actions.setFormData(form);
  });
  useIntakeRequest(intakeAssistant.open);
  const { draft } = state.formData;

  return (
    <>
      <CrudPageLayout
        icon={<ClipboardListIcon className="h-8 w-8" />}
        title="Órdenes"
        description="Cada visita de un vehículo al taller, con sus trabajos, repuestos y estado."
        total={state.total}
        countLabel={state.total === 1 ? 'orden' : 'órdenes'}
        createLabel="Nueva orden"
        headerActions={
          <>
            {canWriteRecords ? (
              <Button variant="outline" onClick={intakeAssistant.open}>
                <SparklesIcon />
                Recepción con IA
              </Button>
            ) : null}
            <OrdersViewSwitch active="list" />
          </>
        }
        onCreateClick={canWriteRecords ? actions.openCreate : undefined}
        error={loadError}
        onClearError={actions.clearError}
        searchInput={
          // On a phone the search takes its own row and the filter shares the next with the count.
          <div className="contents sm:flex sm:flex-1 sm:flex-wrap sm:gap-2">
            <SearchInput
              className="basis-full sm:basis-auto"
              value={state.search}
              onChange={actions.setSearch}
              placeholder="Número, patente, vehículo o cliente"
              label="Buscar órdenes"
            />
            <Select
              value={status}
              onValueChange={(value) => {
                changeStatusFilter(value as ServiceOrderStatus | typeof ALL_STATUSES);
              }}
            >
              <SelectTrigger
                className="flex-1 sm:w-48 sm:flex-none"
                aria-label="Filtrar por estado"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_STATUSES}>Todos los estados</SelectItem>
                {statusOrder.map((value) => (
                  <SelectItem key={value} value={value}>
                    {statusLabels[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
        pagination={
          <Pagination
            page={state.page}
            totalPages={state.totalPages}
            onPrevious={actions.previousPage}
            onNext={actions.nextPage}
          />
        }
      >
        {party ? (
          <OrderHistoryBanner
            kind={'vehicleId' in party ? 'vehicle' : 'customer'}
            sample={state.items[0]}
            {...('vehicleId' in party
              ? {
                  onDownload: () => {
                    void history.download({
                      id: party.vehicleId,
                      plate: state.items[0]?.vehicle.plate ?? null,
                    });
                  },
                  isDownloading: history.downloadingId === party.vehicleId,
                }
              : {})}
          />
        ) : null}
        <ServiceOrdersTable
          orders={state.items}
          covers={covers}
          currency={profile.shop.currency}
          isLoading={state.loading}
          isFiltered={state.search.trim() !== '' || status !== ALL_STATUSES}
        />
      </CrudPageLayout>

      <OpenOrderDialog
        open={state.createOpen}
        formData={state.formData}
        isSaving={isSaving}
        onFormChange={actions.setFormData}
        onSubmit={() => {
          void save();
        }}
        onClose={actions.closeDialogs}
        draftReview={
          draft ? (
            <OrderDraftReview
              draft={draft}
              currency={profile.shop.currency}
              isDisabled={isSaving}
              onChange={(next) => {
                actions.setFormData({ ...state.formData, draft: next });
              }}
            />
          ) : null
        }
        vehiclePicker={
          <SearchPicker
            id="order-vehicle"
            selected={state.formData.vehicle}
            options={vehicleOptions.options}
            search={vehicleOptions.search}
            isOpen={isVehiclePickerOpen}
            isLoading={vehicleOptions.isLoading}
            placeholder="Elegí un vehículo"
            searchPlaceholder="Buscar por patente, marca o dueño"
            emptyMessage="No hay vehículos con ese dato."
            onOpenChange={setIsVehiclePickerOpen}
            onSearchChange={vehicleOptions.setSearch}
            onSelect={(vehicle) => {
              actions.setFormData({ ...state.formData, vehicle });
              setIsVehiclePickerOpen(false);
            }}
          />
        }
      />

      <IntakeAssistantDialog
        open={intakeAssistant.isOpen}
        isConfigured={intakeAssistant.isConfigured}
        canConfigure={canConfigureShop}
        text={intakeAssistant.text}
        photos={intakeAssistant.photos}
        isPreparing={intakeAssistant.isPreparing}
        canRecord={intakeAssistant.canRecord}
        recorder={intakeAssistant.recorder}
        dictation={intakeAssistant.dictation}
        onTextChange={intakeAssistant.setText}
        onAddPhotos={intakeAssistant.addPhotos}
        onRemovePhoto={intakeAssistant.removePhoto}
        onSubmit={() => {
          void intakeAssistant.prepare();
        }}
        onClose={intakeAssistant.close}
      />
    </>
  );
}
