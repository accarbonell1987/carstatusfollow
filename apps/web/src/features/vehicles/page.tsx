'use client';

import { Sheet, SheetContent, SheetTitle } from '@core/ui';
import { CarIcon, FileDownIcon, QrCodeIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import {
  FleetSummaryCard,
  VehicleFormDialog,
  VehicleListFiltersBar,
  VehiclePhotoGrid,
  VehicleRows,
  VehicleSheetCard,
} from './components';
import { useFleetSummary, useVehicles, useVehicleSheet, useVehicleSuggestions } from './hooks';
import {
  hasVehicleFilters,
  NO_VEHICLE_FILTERS,
  type VehicleListFilters,
  type VehicleListView,
} from './vehicle-list';
import type { Vehicle } from './vehicles.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useHistoryDownload } from '@/hooks/use-history-download';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { useSearchOptions } from '@/hooks/use-search-options';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useStickerDownload } from '@/hooks/use-sticker-download';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { useMediaQuery } from '@/shared';
import {
  CrudPageLayout,
  DeleteConfirmationDialog,
  Pagination,
  pickRowActions,
  SearchInput,
  SearchPicker,
  type DataTableRowAction,
} from '@/shared/components';
import type { Customer } from '@/types/entities';

const toOwnerOption = (customer: Customer) => ({
  id: customer.id,
  label: customer.name,
  detail: customer.phone ?? undefined,
});

/**
 * The shop's vehicles: a list (or a grid of photos) with quick filters, and a side panel that
 * sums up the fleet or shows the picked vehicle. On a phone the vehicle opens full screen.
 */
export function VehiclesPage() {
  const [filters, setFilters] = useState<VehicleListFilters>(NO_VEHICLE_FILTERS);
  const [view, setView] = useState<VehicleListView>('list');
  const [picked, setPicked] = useState<Vehicle | null>(null);
  const [now] = useState(() => new Date());
  const { state, loadError, actions, save, remove, isSaving } = useVehicles(filters);
  const covers = useVehicleCovers(state.items.map((vehicle) => vehicle.id));
  const { canWriteRecords, canDeleteRecords } = usePermissions();
  const { hasPortal, hasMaintenance } = usePlan();
  const { profile } = useStaffSession();
  const isWide = useMediaQuery('(min-width: 1024px)');
  // A save refreshes the list; the panel follows the fresh copy of the picked vehicle.
  const selected = picked
    ? (state.items.find((vehicle) => vehicle.id === picked.id) ?? picked)
    : null;
  const sheet = useVehicleSheet(selected?.id ?? null);
  const summary = useFleetSummary(state.total);
  const history = useHistoryDownload();
  const sticker = useStickerDownload();
  const [isOwnerPickerOpen, setIsOwnerPickerOpen] = useState(false);
  const { customers } = useDomainServices();
  const ownerOptions = useSearchOptions(customers, toOwnerOption, isOwnerPickerOpen);
  const owner = state.formData.owner;
  const isFormOpen = state.createOpen || state.editOpen;
  const { makeSuggestions, modelSuggestions } = useVehicleSuggestions({
    type: state.formData.type,
    make: state.formData.make,
    model: state.formData.model,
    isEnabled: isFormOpen,
  });

  const handleSave = () => {
    void save();
  };

  const handleDelete = () => {
    const deletedId = state.selectedItem?.id;
    void remove().then(() => {
      // The panel lets go of a vehicle that is gone; a failed delete just closes it too.
      setPicked((current) => (current?.id === deletedId ? null : current));
    });
  };

  const toDelete = state.selectedItem;
  const deleteLabel = toDelete
    ? `${toDelete.make} ${toDelete.model}${toDelete.plate ? ` (${toDelete.plate})` : ''}`
    : '';

  const getMenuActions = (vehicle: Vehicle): DataTableRowAction[] =>
    pickRowActions(
      {
        key: 'history',
        label: 'Descargar historial (PDF)',
        icon: FileDownIcon,
        isDisabled: history.downloadingId === vehicle.id,
        onSelect: () => {
          void history.download(vehicle);
        },
      },
      hasPortal
        ? {
            key: 'sticker',
            label: 'Etiqueta QR',
            title: 'Etiqueta QR para el portal del cliente (PDF)',
            icon: QrCodeIcon,
            isDisabled: sticker.downloadingId === vehicle.id,
            onSelect: () => {
              void sticker.download(vehicle);
            },
          }
        : null,
      canDeleteRecords
        ? {
            key: 'delete',
            label: 'Borrar',
            icon: Trash2Icon,
            isDestructive: true,
            onSelect: () => {
              actions.openDelete(vehicle);
            },
          }
        : null
    );

  const changeFilters = (next: VehicleListFilters) => {
    setFilters(next);
    actions.setPage(1);
  };

  const closeSheet = () => {
    setPicked(null);
  };

  const sheetCard = selected ? (
    <VehicleSheetCard
      vehicle={selected}
      photos={sheet.photos}
      recentOrders={sheet.recentOrders}
      maintenancePlan={sheet.maintenancePlan}
      isLoading={sheet.isLoading}
      shopName={profile.shop.name}
      currency={profile.shop.currency}
      now={now}
      canStartReception={canWriteRecords}
      onEdit={
        canWriteRecords
          ? () => {
              actions.openEdit(selected);
            }
          : undefined
      }
      menuActions={getMenuActions(selected)}
      onClose={closeSheet}
    />
  ) : null;

  const collection = {
    vehicles: state.items,
    covers,
    selectedId: selected?.id ?? null,
    onSelect: (vehicle: Vehicle) => {
      setPicked(vehicle.id === selected?.id ? null : vehicle);
    },
    getMenuActions,
    canStartReception: canWriteRecords,
    isLoading: state.loading,
    isFiltered: state.search.trim() !== '' || hasVehicleFilters(filters),
    now,
  };

  return (
    <>
      <CrudPageLayout
        icon={<CarIcon className="h-8 w-8" />}
        title="Vehículos"
        description="Autos, motos, camiones y maquinaria de los clientes. Tocá uno para ver su ficha."
        total={state.total}
        countLabel={state.total === 1 ? 'vehículo' : 'vehículos'}
        createLabel="Nuevo vehículo"
        onCreateClick={canWriteRecords ? actions.openCreate : undefined}
        error={loadError}
        onClearError={actions.clearError}
        isBare
        searchInput={
          <>
            <SearchInput
              className="basis-full sm:basis-auto"
              value={state.search}
              onChange={actions.setSearch}
              placeholder="Patente, VIN, marca, modelo o dueño"
              label="Buscar vehículos"
            />
            <VehicleListFiltersBar
              filters={filters}
              onChange={changeFilters}
              view={view}
              onViewChange={setView}
              canFilterServiceDue={hasMaintenance}
            />
          </>
        }
        aside={
          isWide
            ? (sheetCard ?? <FleetSummaryCard summary={summary} hasMaintenance={hasMaintenance} />)
            : undefined
        }
        pagination={
          <Pagination
            page={state.page}
            totalPages={state.totalPages}
            shown={state.items.length}
            total={state.total}
            onPrevious={actions.previousPage}
            onNext={actions.nextPage}
          />
        }
      >
        {view === 'list' ? <VehicleRows {...collection} /> : <VehiclePhotoGrid {...collection} />}
      </CrudPageLayout>

      <Sheet
        open={!isWide && sheetCard !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            closeSheet();
          }
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto p-0 sm:max-w-md [&>button]:hidden"
        >
          <SheetTitle className="sr-only">
            {selected ? `${selected.make} ${selected.model}` : 'Vehículo'}
          </SheetTitle>
          {sheetCard}
        </SheetContent>
      </Sheet>

      <VehicleFormDialog
        open={isFormOpen}
        isEditing={state.editOpen}
        formData={state.formData}
        makeSuggestions={makeSuggestions}
        modelSuggestions={modelSuggestions}
        isSaving={isSaving}
        onFormChange={actions.setFormData}
        onSubmit={handleSave}
        onClose={actions.closeDialogs}
        ownerPicker={
          <SearchPicker
            id="vehicle-owner"
            selected={owner ? { id: owner.id, label: owner.name } : null}
            options={ownerOptions.options}
            search={ownerOptions.search}
            isOpen={isOwnerPickerOpen}
            isLoading={ownerOptions.isLoading}
            onOpenChange={setIsOwnerPickerOpen}
            placeholder="Elegí un cliente"
            searchPlaceholder="Buscar por nombre o teléfono"
            emptyMessage="No hay clientes con ese dato."
            onSearchChange={ownerOptions.setSearch}
            onSelect={(option) => {
              actions.setFormData({
                ...state.formData,
                owner: { id: option.id, name: option.label },
              });
              setIsOwnerPickerOpen(false);
            }}
          />
        }
      />

      <DeleteConfirmationDialog
        open={state.deleteOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            actions.closeDialogs();
          }
        }}
        entityType="vehículo"
        itemName={deleteLabel}
        onConfirm={handleDelete}
        loading={isSaving}
      />
    </>
  );
}
