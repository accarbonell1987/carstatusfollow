'use client';

import { CarIcon } from 'lucide-react';
import { useState } from 'react';

import { VehicleFormDialog, VehiclesTable } from './components';
import { useVehicles, useVehicleSuggestions } from './hooks';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useHistoryDownload } from '@/hooks/use-history-download';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { useSearchOptions } from '@/hooks/use-search-options';
import { useStickerDownload } from '@/hooks/use-sticker-download';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import {
  CrudPageLayout,
  DeleteConfirmationDialog,
  Pagination,
  SearchInput,
  SearchPicker,
} from '@/shared/components';
import type { Customer } from '@/types/entities';

const toOwnerOption = (customer: Customer) => ({
  id: customer.id,
  label: customer.name,
  detail: customer.phone ?? undefined,
});

export function VehiclesPage() {
  const { state, loadError, actions, save, remove, isSaving } = useVehicles();
  const covers = useVehicleCovers(state.items.map((vehicle) => vehicle.id));
  const { canWriteRecords, canDeleteRecords } = usePermissions();
  const { hasPortal } = usePlan();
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
    void remove();
  };

  const selected = state.selectedItem;
  const deleteLabel = selected
    ? `${selected.make} ${selected.model}${selected.plate ? ` (${selected.plate})` : ''}`
    : '';

  return (
    <>
      <CrudPageLayout
        icon={<CarIcon className="h-8 w-8" />}
        title="Vehículos"
        description="Autos, motos, camiones y maquinaria de los clientes del taller."
        total={state.total}
        countLabel={state.total === 1 ? 'vehículo' : 'vehículos'}
        createLabel="Nuevo vehículo"
        onCreateClick={canWriteRecords ? actions.openCreate : undefined}
        error={loadError}
        onClearError={actions.clearError}
        searchInput={
          <SearchInput
            value={state.search}
            onChange={actions.setSearch}
            placeholder="Patente, VIN, marca, modelo o dueño"
            label="Buscar vehículos"
          />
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
        <VehiclesTable
          vehicles={state.items}
          covers={covers}
          isLoading={state.loading}
          isFiltered={state.search.trim() !== ''}
          onEdit={canWriteRecords ? actions.openEdit : undefined}
          onDelete={canDeleteRecords ? actions.openDelete : undefined}
          onDownloadHistory={(vehicle) => {
            void history.download(vehicle);
          }}
          downloadingId={history.downloadingId}
          onDownloadSticker={
            hasPortal
              ? (vehicle) => {
                  void sticker.download(vehicle);
                }
              : undefined
          }
          downloadingStickerId={sticker.downloadingId}
        />
      </CrudPageLayout>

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
