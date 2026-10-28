'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ArrowLeftIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import {
  DiagnosisSuggestionDialog,
  ItemFormDialog,
  OrderIntakeCard,
  OrderItemsCard,
  OrderNotesCard,
  OrderLogCard,
  OrderPhotosCard,
  OrderCustomerCard,
  OrderHeaderCard,
  OrderMobileBar,
  OrderSideRail,
  OrderStatusActions,
  OrderTotalCard,
} from './components';
import {
  useDiagnosisAssistant,
  useItemDialog,
  useNewCatalogEntry,
  useOrderCustomer,
  useOrderDetailsForm,
  useOrderIntake,
  useOrderLogNotes,
  useOrderNotices,
  useOrderPhotos,
  useOrderStatusHistory,
  useServiceOrder,
} from './hooks';
import { buildActivity, getNotifyBlockReason, isOrderLogOpen } from './order-activity';
import { deriveOrderStages, describeOrderSubtitle } from './order-stages';
import {
  describeOrderForCustomer,
  isOrderEditable,
  toItemCreate,
  toItemUpdate,
  type ServiceOrderStatus,
} from './service-orders.types';

import { useAutosave } from '@/hooks/use-autosave';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { usePortalLink } from '@/hooks/use-portal-link';
import { useOrderRepairStage } from '@/hooks/use-repair-links';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { useVehicleRecord } from '@/hooks/use-vehicle-record';
import { isNoticeStatus, routes } from '@/shared';
import {
  PartFormDialog,
  PhotoViewerDialog,
  PortalLinkDialog,
  RepairStageLink,
  SearchPicker,
  ServiceTypeFormDialog,
  WhatsAppButton,
  VehicleBriefCard,
} from '@/shared/components';
import type { Photo } from '@/types/entities';

export function ServiceOrderPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useStaffSession();
  const currency = profile.shop.currency;
  const {
    order,
    loadError,
    isSaving,
    changeStatus,
    saveDetails,
    autosaveDetails,
    addItem,
    addItemQuietly,
    updateItem,
    removeItem,
  } = useServiceOrder(id);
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
  const logNotes = useOrderLogNotes(id);
  const intake = useOrderIntake(id);
  const history = useOrderStatusHistory(id, order?.updatedAt);
  const customer = useOrderCustomer(order?.customer.id);
  const vehicleRecord = useVehicleRecord(order?.vehicle.id);
  const intakeAutosave = useAutosave({
    changeKey: JSON.stringify(intake.form),
    isDirty: intake.isDirty,
    isEnabled: canWriteRecords,
    save: intake.autosave,
  });
  const saveNotes = async () => {
    const changes = details.toChanges('details');
    return Object.keys(changes).length === 0 ? true : autosaveDetails(changes);
  };
  const notesAutosave = useAutosave({
    changeKey: JSON.stringify(details.form),
    isDirty: details.isDetailsDirty && details.isOdometerValid,
    isEnabled: canWriteRecords,
    save: saveNotes,
  });
  const diagnosisAssistant = useDiagnosisAssistant({
    orderId: id,
    text: details.form?.diagnosis ?? '',
    canWrite: canWriteRecords,
    canAddItems: order ? isOrderEditable(order.status) : false,
    saveNotes,
    // The accepted text goes through the notes box and its save, like anything the person types:
    // if the save fails it stays in the box with the autosave's "Reintentar".
    applyDiagnosis: (diagnosis) => {
      details.setForm((current) => (current ? { ...current, diagnosis } : current));
      return autosaveDetails({ diagnosis: diagnosis === '' ? null : diagnosis });
    },
    addItem: addItemQuietly,
  });

  const backLink = (
    <Button variant="ghost" asChild className="self-start">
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
  const isLogOpen = isOrderLogOpen(order.status);

  const handleStatusChange = (status: ServiceOrderStatus) => {
    void changeStatus(status).then(notices.reload);
  };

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

  const customerMessage = describeOrderForCustomer(order, profile.shop.name, currency);

  return (
    <div className="container mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 pb-28 lg:pb-8">
      {backLink}
      {stageLink ? <RepairStageLink link={stageLink} variant="banner" /> : null}
      <OrderHeaderCard
        order={order}
        subtitle={describeOrderSubtitle(order, new Date())}
        stages={deriveOrderStages(order, history)}
        coverUrl={covers[order.vehicle.id]}
        actions={
          <OrderStatusActions
            status={order.status}
            isSaving={isSaving}
            part="main"
            onChange={handleStatusChange}
          />
        }
        links={
          <>
            <WhatsAppButton
              phone={order.customer.phone}
              message={customerMessage}
              variant="ghost"
            />
            {/* On a phone the bottom bar's menu already offers it. */}
            <span className="hidden lg:contents">
              <OrderStatusActions
                status={order.status}
                isSaving={isSaving}
                part="destructive"
                onChange={handleStatusChange}
              />
            </span>
          </>
        }
      />
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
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
          {/* Photos and the reception summary side by side; editing the reception takes the row. */}
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <OrderPhotosCard
              photos={photos.photos}
              loadError={photos.loadError}
              pendingUploads={photos.pendingUploads}
              onAddToSlot={
                canWriteRecords
                  ? (slot, files) => {
                      void photos.upload(files, slot);
                    }
                  : undefined
              }
              onAddMany={
                canWriteRecords
                  ? (items) => {
                      void photos.uploadTagged(items);
                    }
                  : undefined
              }
              vehicleType={vehicleRecord?.type}
              onOpen={setViewedPhoto}
            />
            {intake.form ? (
              <div className="xl:has-[[data-editing=true]]:col-span-2">
                <OrderIntakeCard
                  orderStatus={order.status}
                  vehicleType={vehicleRecord?.type}
                  intake={intake.intake}
                  voiceNote={intake.voiceNote}
                  form={intake.form}
                  status={intakeAutosave.status}
                  onChange={canWriteRecords ? intake.setForm : undefined}
                  onFlush={intakeAutosave.flush}
                  onRetry={intakeAutosave.retry}
                />
              </div>
            ) : null}
          </div>
          <OrderNotesCard
            form={details.form}
            status={notesAutosave.status}
            isOdometerValid={details.isOdometerValid}
            onChange={canWriteRecords ? details.setForm : undefined}
            onFlush={notesAutosave.flush}
            onRetry={notesAutosave.retry}
            diagnosisAssistant={
              diagnosisAssistant.isAvailable
                ? {
                    canRun: diagnosisAssistant.canRun,
                    isRunning: diagnosisAssistant.isRunning,
                    isTooLong: diagnosisAssistant.isTooLong,
                    onComplete: () => {
                      void diagnosisAssistant.run();
                    },
                  }
                : undefined
            }
          />
          <OrderLogCard
            entries={buildActivity({
              history,
              photos: photos.photos,
              notices: notices.notices,
              intake: intake.intake,
              notes: logNotes.notes,
              viewer: isLogOpen
                ? {
                    userId: profile.user.id,
                    isOwner: profile.role === 'owner',
                    canWrite: canWriteRecords,
                  }
                : null,
            })}
            writerName={profile.user.name}
            isOpen={isLogOpen}
            onAdd={canWriteRecords ? logNotes.add : undefined}
            onEdit={logNotes.edit}
            onDelete={logNotes.remove}
            hasNotices={hasPortal}
            isNotifyOn={order.notifyCustomer}
            notifyBlockReason={getNotifyBlockReason({
              canWrite: canWriteRecords,
              isEditable,
              hasEmail: customer ? Boolean(customer.email) : undefined,
            })}
            isSaving={isSaving || logNotes.isSaving}
            isSending={notices.isSending}
            onNotifyChange={
              canWriteRecords && isEditable && customer?.email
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
        </div>
        <OrderSideRail>
          <div className="hidden lg:block">
            <OrderTotalCard
              order={order}
              currency={currency}
              isSaving={isSaving}
              onChange={handleStatusChange}
            />
          </div>
          <VehicleBriefCard
            vehicle={order.vehicle}
            record={vehicleRecord}
            coverUrl={covers[order.vehicle.id]}
            km={order.odometerIn}
            kmNote="al entrar"
          />
          <OrderCustomerCard
            customer={order.customer}
            email={customer ? customer.email : undefined}
            customerMessage={customerMessage}
            onSharePortal={
              canWriteRecords && hasPortal
                ? () => {
                    void portalLink.open(order.customer);
                  }
                : undefined
            }
          />
        </OrderSideRail>
      </div>

      <OrderMobileBar
        status={order.status}
        total={order.total}
        currency={currency}
        isSaving={isSaving}
        onChange={handleStatusChange}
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
                <Button type="button" variant="outline" onClick={handleNewCatalogEntry}>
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

      <DiagnosisSuggestionDialog
        proposal={diagnosisAssistant.proposal}
        currentText={details.form.diagnosis}
        currency={currency}
        canAddItems={isEditable}
        isTooLong={diagnosisAssistant.application?.isTooLong ?? false}
        isApplying={diagnosisAssistant.isApplying}
        onDiagnosisChange={diagnosisAssistant.setDiagnosis}
        onIncludeFindingsChange={diagnosisAssistant.setIncludeFindings}
        onToggleItem={diagnosisAssistant.toggleItem}
        onApply={() => {
          void diagnosisAssistant.apply();
        }}
        onCancel={diagnosisAssistant.dismiss}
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
