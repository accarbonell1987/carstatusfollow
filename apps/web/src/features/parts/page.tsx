'use client';

import { PackageIcon } from 'lucide-react';

import { PartFormDialog, PartsTable, PriceChangeButton } from './components';
import { useParts, usePriceChange } from './hooks';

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

export function PartsPage() {
  const { state, loadError, actions, save, remove, isSaving } = useParts();
  const { canEditCatalog } = usePermissions();
  const { profile } = useStaffSession();
  const starterCatalog = useStarterCatalog({ onLoaded: actions.refresh });
  const priceChange = usePriceChange({
    shopId: profile.shop.id,
    onSettled: actions.refresh,
  });

  const handleSave = () => {
    void save();
  };

  const handleDelete = () => {
    void remove();
  };

  return (
    <>
      <CrudPageLayout
        icon={<PackageIcon className="h-8 w-8" />}
        title="Repuestos"
        description="Los repuestos que usa el taller, con su precio de referencia."
        total={state.total}
        countLabel={state.total === 1 ? 'repuesto' : 'repuestos'}
        createLabel="Nuevo repuesto"
        onCreateClick={canEditCatalog ? actions.openCreate : undefined}
        headerActions={
          canEditCatalog ? (
            <>
              <StarterCatalogButton {...starterCatalog} />
              <PriceChangeButton currency={profile.shop.currency} {...priceChange} />
            </>
          ) : null
        }
        error={loadError}
        onClearError={actions.clearError}
        searchInput={
          <SearchInput
            value={state.search}
            onChange={actions.setSearch}
            placeholder="Nombre, código o marca"
            label="Buscar repuestos"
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
        <PartsTable
          parts={state.items}
          currency={profile.shop.currency}
          isLoading={state.loading}
          isFiltered={state.search.trim() !== ''}
          onEdit={canEditCatalog ? actions.openEdit : undefined}
          onDelete={canEditCatalog ? actions.openDelete : undefined}
        />
      </CrudPageLayout>

      <PartFormDialog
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
        entityType="repuesto"
        itemName={state.selectedItem?.name ?? ''}
        onConfirm={handleDelete}
        loading={isSaving}
      />
    </>
  );
}
