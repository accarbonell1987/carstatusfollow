'use client';

import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui';
import { ClipboardCheckIcon, ClipboardListIcon } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

import {
  OrderHistoryBanner,
  OrdersViewSwitch,
  QuickOrderDialog,
  ServiceOrdersTable,
} from './components';
import { useQuickOrder, useServiceOrders } from './hooks';
import { ALL_STATUSES, statusLabels, statusOrder } from './service-orders.constants';
import type { ServiceOrderStatus } from './service-orders.types';

import { useHistoryDownload } from '@/hooks/use-history-download';
import { usePermissions } from '@/hooks/use-permissions';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { routes } from '@/shared';
import { CrudPageLayout, Pagination, SearchInput, SearchPicker } from '@/shared/components';

/** Suspense: the list reads its history filter from the URL. */
export function ServiceOrdersPage() {
  return (
    <Suspense>
      <ServiceOrdersList />
    </Suspense>
  );
}

function ServiceOrdersList() {
  const { state, loadError, actions, status, changeStatusFilter, party } = useServiceOrders();
  const { canWriteRecords } = usePermissions();
  const quickOrder = useQuickOrder();
  const history = useHistoryDownload();
  const { profile } = useStaffSession();
  const covers = useVehicleCovers(state.items.map((order) => order.vehicle.id));
  const vehicleId = party && 'vehicleId' in party ? party.vehicleId : null;

  return (
    <>
      <CrudPageLayout
        icon={<ClipboardListIcon className="h-8 w-8" />}
        title="Órdenes"
        description="Cada visita de un vehículo al taller, con sus trabajos, repuestos y estado."
        total={state.total}
        countLabel={state.total === 1 ? 'orden' : 'órdenes'}
        // The full reception lives in the header bar ("Nueva recepción"); here an order opens
        // straight away, and a vehicle's own orders also offer its reception.
        createLabel="Nueva orden"
        headerActions={
          <>
            {canWriteRecords && vehicleId ? (
              <Button variant="outline" asChild>
                <Link href={routes.newReceptionFor(vehicleId)}>
                  <ClipboardCheckIcon />
                  Recibir este vehículo
                </Link>
              </Button>
            ) : null}
            <OrdersViewSwitch active="list" />
          </>
        }
        onCreateClick={canWriteRecords ? quickOrder.open : undefined}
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
            shown={state.items.length}
            total={state.total}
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

      <QuickOrderDialog
        open={quickOrder.isOpen}
        form={quickOrder.form}
        isSaving={quickOrder.isSaving}
        isComplete={quickOrder.isComplete}
        onFormChange={quickOrder.setForm}
        onSubmit={() => {
          void quickOrder.submit();
        }}
        onClose={quickOrder.close}
        vehiclePicker={
          <SearchPicker
            id="quick-order-vehicle"
            selected={quickOrder.form.vehicle}
            options={quickOrder.picker.options}
            search={quickOrder.picker.search}
            isOpen={quickOrder.picker.isOpen}
            isLoading={quickOrder.picker.isLoading}
            placeholder="Elegí un vehículo"
            searchPlaceholder="Buscar por patente, marca o dueño"
            emptyMessage="No hay vehículos con ese dato."
            onOpenChange={quickOrder.picker.setIsOpen}
            onSearchChange={quickOrder.picker.setSearch}
            onSelect={quickOrder.picker.pick}
          />
        }
      />
    </>
  );
}
