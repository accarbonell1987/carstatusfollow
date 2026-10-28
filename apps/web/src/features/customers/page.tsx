'use client';

import { Input, Sheet, SheetContent, SheetTitle } from '@core/ui';
import { CarIcon, ClipboardListIcon, PencilIcon, Trash2Icon, UsersIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  CustomerFormDialog,
  CustomerListFiltersBar,
  CustomerRows,
  CustomerSheetCard,
  CustomerSummaryCard,
} from './components';
import {
  describeCustomerGreeting,
  hasCustomerFilters,
  NO_CUSTOMER_FILTERS,
  type CustomerListFilters,
} from './customer-list';
import type { Customer } from './customers.types';
import {
  useCustomers,
  useCustomerSheet,
  useCustomerSummary,
  useCustomerVehicleForm,
} from './hooks';

import { useVehicleSuggestions, VehicleFormDialog } from '@/features/vehicles';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { usePortalLink } from '@/hooks/use-portal-link';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { routes, useMediaQuery } from '@/shared';
import {
  CrudPageLayout,
  DeleteConfirmationDialog,
  Pagination,
  pickRowActions,
  PortalLinkDialog,
  SearchInput,
  type DataTableRowAction,
} from '@/shared/components';

/**
 * The shop's customers: a list with quick filters, and a side panel that counts who hears
 * from the shop or shows the picked customer. On a phone the customer opens full screen.
 */
export function CustomersPage() {
  const [filters, setFilters] = useState<CustomerListFilters>(NO_CUSTOMER_FILTERS);
  const [picked, setPicked] = useState<Customer | null>(null);
  const { state, loadError, actions, save, remove, isSaving } = useCustomers(filters);
  const { canWriteRecords, canDeleteRecords } = usePermissions();
  const { hasPortal } = usePlan();
  const { profile } = useStaffSession();
  const portalLink = usePortalLink();
  const router = useRouter();
  const isWide = useMediaQuery('(min-width: 1024px)');
  // A save refreshes the list; the panel follows the fresh copy of the picked customer.
  const selected = picked
    ? (state.items.find((customer) => customer.id === picked.id) ?? picked)
    : null;
  const sheet = useCustomerSheet(selected?.id ?? null, () => {
    void actions.refresh();
  });
  const covers = useVehicleCovers(sheet.vehicles.map((vehicle) => vehicle.id));
  const summary = useCustomerSummary(state.total);
  // A vehicle added here shows up in the panel and in the customer's vehicle count.
  const vehicleForm = useCustomerVehicleForm(() => {
    sheet.reload();
    void actions.refresh();
  });
  const { makeSuggestions, modelSuggestions } = useVehicleSuggestions({
    type: vehicleForm.formData?.type ?? 'car',
    make: vehicleForm.formData?.make ?? '',
    model: vehicleForm.formData?.model ?? '',
    isEnabled: vehicleForm.formData !== null,
  });

  const handleSave = () => {
    void save();
  };

  const handleDelete = () => {
    const deletedId = state.selectedItem?.id;
    void remove().then(() => {
      // The panel lets go of a customer that is gone; a failed delete just closes it too.
      setPicked((current) => (current?.id === deletedId ? null : current));
    });
  };

  const sharePortal = (customer: Customer) => {
    void portalLink.open(customer);
  };

  const getMenuActions = (customer: Customer): DataTableRowAction[] =>
    pickRowActions(
      {
        key: 'orders',
        label: 'Ver sus órdenes',
        icon: ClipboardListIcon,
        onSelect: () => {
          router.push(routes.customerHistory(customer.id));
        },
      },
      canWriteRecords
        ? {
            key: 'new-vehicle',
            label: 'Nuevo veh\u00edculo',
            icon: CarIcon,
            onSelect: () => {
              vehicleForm.openFor(customer);
            },
          }
        : null,
      canWriteRecords
        ? {
            key: 'edit',
            label: 'Editar',
            icon: PencilIcon,
            onSelect: () => {
              actions.openEdit(customer);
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
              actions.openDelete(customer);
            },
          }
        : null
    );

  const changeFilters = (next: CustomerListFilters) => {
    setFilters(next);
    actions.setPage(1);
  };

  const closeSheet = () => {
    setPicked(null);
  };

  const sheetCard = selected ? (
    <CustomerSheetCard
      key={selected.id}
      customer={selected}
      vehicles={sheet.vehicles}
      covers={covers}
      recentOrders={sheet.recentOrders}
      orderCount={sheet.orderCount}
      isLoading={sheet.isLoading}
      shopName={profile.shop.name}
      currency={profile.shop.currency}
      hasPortal={hasPortal}
      canWrite={canWriteRecords}
      isSavingNotes={sheet.isSavingNotes}
      onSaveNotes={(notes) => {
        void sheet.saveNotes(notes);
      }}
      onEdit={() => {
        actions.openEdit(selected);
      }}
      onSharePortal={() => {
        sharePortal(selected);
      }}
      onAddVehicle={
        canWriteRecords
          ? () => {
              vehicleForm.openFor(selected);
            }
          : undefined
      }
      menuActions={pickRowActions(
        canDeleteRecords
          ? {
              key: 'delete',
              label: 'Borrar',
              icon: Trash2Icon,
              isDestructive: true,
              onSelect: () => {
                actions.openDelete(selected);
              },
            }
          : null
      )}
      onClose={closeSheet}
    />
  ) : null;

  return (
    <>
      <CrudPageLayout
        icon={<UsersIcon className="h-8 w-8" />}
        title="Clientes"
        description="Personas y empresas dueñas de los vehículos. Tocá uno para ver su ficha."
        total={state.total}
        countLabel={state.total === 1 ? 'cliente' : 'clientes'}
        createLabel="Nuevo cliente"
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
              placeholder="Nombre, teléfono, email o documento"
              label="Buscar clientes"
            />
            <CustomerListFiltersBar
              filters={filters}
              onChange={changeFilters}
              canFilterPortal={hasPortal}
            />
          </>
        }
        aside={
          isWide
            ? (sheetCard ?? (
                <CustomerSummaryCard summary={summary} hasPortal={hasPortal} onSelect={setPicked} />
              ))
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
        <CustomerRows
          customers={state.items}
          selectedId={selected?.id ?? null}
          onSelect={(customer) => {
            setPicked(customer.id === selected?.id ? null : customer);
          }}
          getMenuActions={getMenuActions}
          onSharePortal={canWriteRecords && hasPortal ? sharePortal : undefined}
          greetingFor={(customer) => describeCustomerGreeting(customer.name, profile.shop.name)}
          isLoading={state.loading}
          isFiltered={state.search.trim() !== '' || hasCustomerFilters(filters)}
        />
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
          <SheetTitle className="sr-only">{selected?.name ?? 'Cliente'}</SheetTitle>
          {sheetCard}
        </SheetContent>
      </Sheet>

      <CustomerFormDialog
        open={state.createOpen || state.editOpen}
        isEditing={state.editOpen}
        formData={state.formData}
        isSaving={isSaving}
        onFormChange={actions.setFormData}
        onSubmit={handleSave}
        onClose={actions.closeDialogs}
      />

      {vehicleForm.formData ? (
        <VehicleFormDialog
          open
          isEditing={false}
          formData={vehicleForm.formData}
          makeSuggestions={makeSuggestions}
          modelSuggestions={modelSuggestions}
          isSaving={vehicleForm.isSaving}
          onFormChange={vehicleForm.setFormData}
          onSubmit={() => {
            void vehicleForm.save();
          }}
          onClose={vehicleForm.close}
          ownerPicker={
            <Input
              id="vehicle-owner"
              value={vehicleForm.formData.owner?.name ?? ''}
              readOnly
              disabled
            />
          }
        />
      ) : null}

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
