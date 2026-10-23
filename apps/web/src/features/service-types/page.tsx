'use client';

import { WrenchIcon } from 'lucide-react';

import { ServiceTypeFormDialog, ServiceTypesTable } from './components';
import { useServiceTypes } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useStarterCatalog } from '@/hooks/use-starter-catalog';
import {
  CrudPageLayout,
  DeleteConfirmationDialog,
  Pagination,
  SearchInput,
  StarterCatalogButton,
} from '@/shared/components';

export function ServiceTypesPage() {
  const { state, loadError, actions, save, remove, isSaving } = useServiceTypes();
  const { canEditCatalog } = usePermissions();
  const { profile } = useStaffSession();
  const starterCatalog = useStarterCatalog({ onLoaded: actions.refresh });

  const handleSave = () => {
    void save();
  };

  const handleDelete = () => {
    void remove();
  };

  return (
    <>
      <CrudPageLayout
        icon={<WrenchIcon className="h-8 w-8" />}
        title="Servicios"
        description="Los trabajos que hace el taller, con su precio de mano de obra de referencia."
        total={state.total}
        countLabel={state.total === 1 ? 'servicio' : 'servicios'}
        createLabel="Nuevo servicio"
        onCreateClick={canEditCatalog ? actions.openCreate : undefined}
        headerActions={canEditCatalog ? <StarterCatalogButton {...starterCatalog} /> : null}
        error={loadError}
        onClearError={actions.clearError}
        searchInput={
          <SearchInput
            value={state.search}
            onChange={actions.setSearch}
            placeholder="Nombre o descripción"
            label="Buscar servicios"
          />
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
        <ServiceTypesTable
          serviceTypes={state.items}
          currency={profile.shop.currency}
          isLoading={state.loading}
          isFiltered={state.search.trim() !== ''}
          onEdit={canEditCatalog ? actions.openEdit : undefined}
          onDelete={canEditCatalog ? actions.openDelete : undefined}
        />
      </CrudPageLayout>

      <ServiceTypeFormDialog
        open={state.createOpen || state.editOpen}
        isEditing={state.editOpen}
        formData={state.formData}
        isSaving={isSaving}
        currency={profile.shop.currency}
        onFormChange={actions.setFormData}
        onSubmit={handleSave}
        onClose={actions.closeDialogs}
      />

      <DeleteConfirmationDialog
        open={state.deleteOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            actions.closeDialogs();
          }
        }}
        entityType="servicio"
        itemName={state.selectedItem?.name ?? ''}
        onConfirm={handleDelete}
        loading={isSaving}
      />
    </>
  );
}
