'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import {
  ItemFormDialog,
  OrderItemsCard,
  OrderNotesCard,
  OrderStatusActions,
  OrderSummaryCard,
} from './components';
import { useItemDialog, useOrderDetailsForm, useServiceOrder } from './hooks';
import { isOrderEditable, toItemCreate, toItemUpdate } from './service-orders.types';

import { useStaffSession } from '@/hooks/use-staff-session';
import { routes } from '@/shared';
import { SearchPicker } from '@/shared/components';

export function ServiceOrderPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useStaffSession();
  const currency = profile.shop.currency;
  const { order, loadError, isSaving, changeStatus, saveDetails, addItem, updateItem, removeItem } =
    useServiceOrder(id);
  const details = useOrderDetailsForm(order);
  const itemDialog = useItemDialog(currency);

  const backLink = (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link href={routes.serviceOrders}>
        <ArrowLeftIcon />
        Órdenes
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

  if (!order || !details.form) {
    return null;
  }

  const isEditable = isOrderEditable(order.status);

  const handleItemSubmit = async () => {
    const { editingItem, form } = itemDialog;
    const isDone = editingItem
      ? await updateItem(editingItem.id, toItemUpdate(form))
      : await addItem(toItemCreate(form));
    if (isDone) {
      itemDialog.close();
    }
  };

  return (
    <div className="container mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      {backLink}
      <OrderSummaryCard order={order} />
      <OrderStatusActions
        status={order.status}
        isSaving={isSaving}
        onChange={(status) => {
          void changeStatus(status);
        }}
      />
      <OrderItemsCard
        order={order}
        currency={currency}
        isEditable={isEditable}
        isSaving={isSaving}
        tax={details.form.tax}
        isTaxDirty={details.isTaxDirty}
        isTaxValid={details.isTaxValid}
        onTaxChange={(tax) => {
          if (details.form) {
            details.setForm({ ...details.form, tax });
          }
        }}
        onTaxSave={() => {
          void saveDetails(details.toChanges('tax'));
        }}
        onAdd={itemDialog.openAdd}
        onEdit={itemDialog.openEdit}
        onRemove={(item) => {
          void removeItem(item.id);
        }}
      />
      <OrderNotesCard
        form={details.form}
        isDirty={details.isDetailsDirty}
        isValid={details.isOdometerValid}
        isSaving={isSaving}
        onChange={details.setForm}
        onSave={() => {
          void saveDetails(details.toChanges('details'));
        }}
      />

      <ItemFormDialog
        open={itemDialog.isOpen}
        isEditing={itemDialog.isEditing}
        formData={itemDialog.form}
        isSaving={isSaving}
        onKindChange={itemDialog.setKind}
        onFormChange={itemDialog.setForm}
        onSubmit={() => {
          void handleItemSubmit();
        }}
        onClose={itemDialog.close}
        catalogPicker={
          <SearchPicker
            id="item-catalog"
            selected={itemDialog.form.catalogEntry}
            options={itemDialog.picker.options}
            search={itemDialog.picker.search}
            isOpen={itemDialog.picker.isOpen}
            isLoading={itemDialog.picker.isLoading}
            placeholder={
              itemDialog.form.kind === 'labor' ? 'Elegí un servicio' : 'Elegí un repuesto'
            }
            searchPlaceholder={
              itemDialog.form.kind === 'labor' ? 'Buscar servicio' : 'Buscar por nombre o código'
            }
            emptyMessage="No hay nada en el catálogo con ese dato."
            onOpenChange={itemDialog.picker.setIsOpen}
            onSearchChange={itemDialog.picker.setSearch}
            onSelect={itemDialog.picker.select}
          />
        }
      />
    </div>
  );
}
