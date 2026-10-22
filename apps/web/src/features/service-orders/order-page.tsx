'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ArrowLeftIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import {
  ItemFormDialog,
  OrderIntakeCard,
  OrderItemsCard,
  OrderNotesCard,
  OrderNoticesCard,
  OrderStatusActions,
  OrderSummaryCard,
} from './components';
import {
  useItemDialog,
  useNewCatalogEntry,
  useOrderDetailsForm,
  useOrderIntake,
  useOrderNotices,
  useOrderPhotos,
  useServiceOrder,
} from './hooks';
import {
  describeOrderForCustomer,
  isOrderEditable,
  toItemCreate,
  toItemUpdate,
} from './service-orders.types';

import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { usePortalLink } from '@/hooks/use-portal-link';
import { useOrderRepairStage } from '@/hooks/use-repair-links';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { isNoticeStatus, routes } from '@/shared';
import {
  PartFormDialog,
  PhotosCard,
  PhotoViewerDialog,
  PortalLinkDialog,
  RepairStageLink,
  SearchPicker,
  ServiceTypeFormDialog,
} from '@/shared/components';
import type { Photo } from '@/types/entities';

export function ServiceOrderPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useStaffSession();
  const currency = profile.shop.currency;
  const { order, loadError, isSaving, changeStatus, saveDetails, addItem, updateItem, removeItem } =
    useServiceOrder(id);
  const details = useOrderDetailsForm(order);
  const itemDialog = useItemDialog(currency);
  const newEntry = useNewCatalogEntry(currency, (created) => {
    itemDialog.picker.selectCreated(created.option, created.price);
  });
  const photos = useOrderPhotos(id);
  const covers = useVehicleCovers(order ? [order.vehicle.id] : []);
  const { canWriteRecords, canCreateCatalogEntries } = usePermissions();
  const { hasPortal } = usePlan();
  const portalLink = usePortalLink();
  const [viewedPhoto, setViewedPhoto] = useState<Photo | null>(null);
  const stageLink = useOrderRepairStage(id);
  const notices = useOrderNotices(id);
  const intake = useOrderIntake(id);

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

  const handleNewCatalogEntry = () => {
    itemDialog.picker.setIsOpen(false);
    newEntry.open(itemDialog.form.kind, itemDialog.picker.search.trim());
  };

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
      {stageLink ? <RepairStageLink link={stageLink} variant="banner" /> : null}
      <OrderSummaryCard
        order={order}
        coverUrl={covers[order.vehicle.id]}
        customerMessage={describeOrderForCustomer(order, profile.shop.name, currency)}
        onSharePortal={
          canWriteRecords && hasPortal
            ? () => {
                void portalLink.open(order.customer);
              }
            : undefined
        }
      />
      <OrderStatusActions
        status={order.status}
        isSaving={isSaving}
        onChange={(status) => {
          void changeStatus(status).then(notices.reload);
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
      <PhotosCard
        photos={photos.photos}
        loadError={photos.loadError}
        pendingUploads={photos.pendingUploads}
        emptyMessage="Sin fotos todavía. Sacale una al auto cuando entra: después sirve para cualquier reclamo."
        onAdd={(files) => {
          void photos.upload(files);
        }}
        onOpen={setViewedPhoto}
      />
      {intake.form ? (
        <OrderIntakeCard
          intake={intake.intake}
          voiceNote={intake.voiceNote}
          form={intake.form}
          isDirty={intake.isDirty}
          isSaving={intake.isSaving}
          onChange={canWriteRecords ? intake.setForm : undefined}
          onSave={() => {
            void intake.save();
          }}
        />
      ) : null}
      {hasPortal ? (
        <OrderNoticesCard
          notices={notices.notices}
          isNotifyOn={order.notifyCustomer}
          isSaving={isSaving}
          isSending={notices.isSending}
          onNotifyChange={
            canWriteRecords && isEditable
              ? (isOn) => {
                  void saveDetails({ notifyCustomer: isOn });
                }
              : undefined
          }
          onSend={
            canWriteRecords && isNoticeStatus(order.status)
              ? () => {
                  void notices.send();
                }
              : undefined
          }
        />
      ) : null}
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

      <PhotoViewerDialog
        photo={viewedPhoto}
        fallbackTitle="Foto de la orden"
        canRemove={canWriteRecords}
        isRemoving={photos.removingId !== null}
        onRemove={(photo) => {
          void photos.remove(photo).then((isRemoved) => {
            if (isRemoved) {
              setViewedPhoto(null);
            }
          });
        }}
        onClose={() => {
          setViewedPhoto(null);
        }}
      />

      <ItemFormDialog
        open={itemDialog.isOpen}
        isEditing={itemDialog.isEditing}
        formData={itemDialog.form}
        isSaving={isSaving}
        currency={currency}
        onKindChange={itemDialog.setKind}
        onFormChange={itemDialog.setForm}
        onSubmit={() => {
          void handleItemSubmit();
        }}
        onClose={itemDialog.close}
        onCreateCatalogEntry={canCreateCatalogEntries ? handleNewCatalogEntry : undefined}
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
            emptyAction={
              canCreateCatalogEntries && itemDialog.picker.search.trim() !== '' ? (
                <Button type="button" size="sm" variant="outline" onClick={handleNewCatalogEntry}>
                  <PlusIcon />
                  Crear “{itemDialog.picker.search.trim()}”
                </Button>
              ) : undefined
            }
            onOpenChange={itemDialog.picker.setIsOpen}
            onSearchChange={itemDialog.picker.setSearch}
            onSelect={itemDialog.picker.select}
          />
        }
      />

      <ServiceTypeFormDialog
        open={newEntry.kind === 'labor'}
        isEditing={false}
        formData={newEntry.serviceTypeForm}
        isSaving={newEntry.isSaving}
        currency={currency}
        onFormChange={newEntry.setServiceTypeForm}
        onSubmit={() => {
          void newEntry.save();
        }}
        onClose={newEntry.close}
      />
      <PartFormDialog
        open={newEntry.kind === 'part'}
        isEditing={false}
        formData={newEntry.partForm}
        isSaving={newEntry.isSaving}
        currency={currency}
        onFormChange={newEntry.setPartForm}
        onSubmit={() => {
          void newEntry.save();
        }}
        onClose={newEntry.close}
      />
    </div>
  );
}
