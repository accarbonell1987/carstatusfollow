'use client';

import { UsersIcon } from 'lucide-react';

import { CustomerFormDialog, CustomersTable } from './components';
import { useCustomers } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { usePortalLink } from '@/hooks/use-portal-link';
import {
  CrudPageLayout,
  DeleteConfirmationDialog,
  Pagination,
  PortalLinkDialog,
  SearchInput,
} from '@/shared/components';

export function CustomersPage() {
  const { state, loadError, actions, save, remove, isSaving } = useCustomers();
  const { canWriteRecords, canDeleteRecords } = usePermissions();
  const { hasPortal } = usePlan();
  const portalLink = usePortalLink();

  const handleSave = () => {
    void save();
  };

  const handleDelete = () => {
    void remove();
  };

  return (
    <>
      <CrudPageLayout
        icon={<UsersIcon className="h-8 w-8" />}
        title="Clientes"
        description="Las personas y empresas dueñas de los vehículos que atiende el taller."
        total={state.total}
        countLabel={state.total === 1 ? 'cliente' : 'clientes'}
        createLabel="Nuevo cliente"
        onCreateClick={canWriteRecords ? actions.openCreate : undefined}
        error={loadError}
        onClearError={actions.clearError}
        searchInput={
          <SearchInput
            value={state.search}
            onChange={actions.setSearch}
            placeholder="Nombre, teléfono, email o documento"
            label="Buscar clientes"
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
        <CustomersTable
          customers={state.items}
          isLoading={state.loading}
          isFiltered={state.search.trim() !== ''}
          onEdit={canWriteRecords ? actions.openEdit : undefined}
          onDelete={canDeleteRecords ? actions.openDelete : undefined}
          onSharePortal={
            canWriteRecords && hasPortal
              ? (customer) => {
                  void portalLink.open(customer);
                }
              : undefined
          }
        />
      </CrudPageLayout>

      <CustomerFormDialog
        open={state.createOpen || state.editOpen}
        isEditing={state.editOpen}
        formData={state.formData}
        isSaving={isSaving}
        onFormChange={actions.setFormData}
        onSubmit={handleSave}
        onClose={actions.closeDialogs}
      />

      <PortalLinkDialog
        customer={portalLink.target}
        link={portalLink.link}
        message={portalLink.message}
        isCreating={portalLink.isCreating}
        errorMessage={portalLink.errorMessage}
        onCopy={() => {
          void portalLink.copy();
        }}
        onClose={portalLink.close}
      />

      <DeleteConfirmationDialog
        open={state.deleteOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            actions.closeDialogs();
          }
        }}
        entityType="cliente"
        itemName={state.selectedItem?.name ?? ''}
        onConfirm={handleDelete}
        loading={isSaving}
      />
    </>
  );
}
