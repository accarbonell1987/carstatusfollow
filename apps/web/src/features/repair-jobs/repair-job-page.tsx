'use client';

import {
  Alert,
  AlertDescription,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@core/ui';
import { ArrowLeftIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import {
  HoldDialog,
  RepairCostsCard,
  RepairDetailsDialog,
  RepairCustomerCard,
  RepairJobHeader,
  SaveTemplateCard,
  SaveTemplateDialog,
  StageActions,
  StageFormDialog,
  StageOrderButtons,
  StageOrderDialog,
} from './components';
import { useRepairDialogs, useRepairJob, useSaveTemplate } from './hooks';
import {
  describeRepairForCustomer,
  moveStage,
  toRepairJobUpdate,
  toStageCreate,
  toStageUpdate,
  type RepairStage,
} from './repair-jobs.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { usePortalLink } from '@/hooks/use-portal-link';
import { useSearchOptions } from '@/hooks/use-search-options';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { useVehicleRecord } from '@/hooks/use-vehicle-record';
import { parseOdometer, routes, todayCalendarDate, toShopTimelineStage } from '@/shared';
import {
  DeleteConfirmationDialog,
  PortalLinkDialog,
  SearchPicker,
  StageTimeline,
  VehicleBriefCard,
} from '@/shared/components';
import type { ServiceOrderSummary } from '@/types/entities';

const orderStatusWords: Record<ServiceOrderSummary['status'], string> = {
  received: 'recibida',
  in_progress: 'en trabajo',
  waiting_parts: 'esperando repuestos',
  finished: 'terminada',
  delivered: 'entregada',
  cancelled: 'cancelada',
};

const toOrderOption = (order: ServiceOrderSummary) => ({
  id: order.id,
  label: `Orden #${String(order.number)} · ${orderStatusWords[order.status]}`,
  detail: order.complaint ?? undefined,
});

/** One repair: its stages as cards, what they cost, and every change to the plan. */
export function RepairJobPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useStaffSession();
  const currency = profile.shop.currency;
  const repair = useRepairJob(id);
  const { job, loadError, isSaving } = repair;
  const covers = useVehicleCovers(job ? [job.vehicle.id] : []);
  const vehicleRecord = useVehicleRecord(job?.vehicle.id);
  const dialogs = useRepairDialogs();
  const { canWriteRecords, canDeleteRecords } = usePermissions();
  const portalLink = usePortalLink();
  const { hasPortal } = usePlan();
  const saveTemplate = useSaveTemplate();
  const { serviceOrders } = useDomainServices();
  const [isOrderPickerOpen, setIsOrderPickerOpen] = useState(false);
  const vehicleId = job?.vehicle.id;
  // Only this vehicle's orders can be linked; the API checks it too.
  const vehicleOrders = useMemo(
    () => ({
      filter: (params: Parameters<typeof serviceOrders.filter>[0]) =>
        serviceOrders.filter({ ...params, vehicleId }),
    }),
    [serviceOrders, vehicleId]
  );
  const orderOptions = useSearchOptions(vehicleOrders, toOrderOption, isOrderPickerOpen);
  const [now] = useState(() => new Date());

  const backLink = (
    <Button variant="ghost" size="sm" asChild className="self-start">
      <Link href={routes.repairJobs}>
        <ArrowLeftIcon />
        Reparaciones
      </Link>
    </Button>
  );

  if (loadError) {
    return (
      <div className="container mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8">
        {backLink}
        <Alert variant="destructive">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!job) {
    return null;
  }

  const canPlan = canWriteRecords && job.status !== 'cancelled';
  const { stageOrder } = dialogs;

  const handleStageSubmit = async () => {
    const { editing, form } = dialogs.stage;
    const isDone = editing
      ? await repair.updateStage(editing.id, toStageUpdate(form))
      : await repair.addStage(toStageCreate(form));
    if (isDone) {
      dialogs.stage.close();
    }
  };

  const handleStageOrderSubmit = async () => {
    const stage = stageOrder.stage;
    if (!stage) {
      return;
    }
    const isDone =
      stageOrder.mode === 'new'
        ? await repair.openStageOrder(stage.id, parseOdometer(stageOrder.odometerIn) ?? null)
        : await repair.linkStageOrder(stage.id, stageOrder.picked?.id ?? '');
    if (isDone) {
      stageOrder.close();
    }
  };

  const handleDeleteConfirm = async () => {
    const target = dialogs.remove.target;
    if (target?.kind === 'stage') {
      if (await repair.removeStage(target.stage.id)) {
        dialogs.remove.close();
      }
    } else if (target?.kind === 'repair') {
      if (await repair.remove()) {
        router.push(routes.repairJobs);
      }
    }
  };

  const customerMessage = describeRepairForCustomer(job, profile.shop.name);
  const sharePortal = hasPortal
    ? () => {
        void portalLink.open(job.customer);
      }
    : undefined;

  const renderStageMenu = (stage: RepairStage) => (
    <StageActions
      stage={stage}
      isFirst={stage.position === 0}
      isLast={stage.position === job.stages.length - 1}
      isSaving={isSaving}
      canUnlink={canDeleteRecords}
      onEdit={() => {
        dialogs.stage.openEdit(stage);
      }}
      onMove={(offset) => {
        void repair.reorderStages(moveStage(job.stages, stage.id, offset));
      }}
      onToggleSkip={() => {
        void repair.updateStage(
          stage.id,
          { isSkipped: !stage.isSkipped },
          stage.isSkipped ? 'Etapa incluida de nuevo.' : 'Etapa salteada.'
        );
      }}
      onUnlink={() => {
        void repair.unlinkStageOrder(stage.id);
      }}
      onDelete={() => {
        dialogs.remove.ask({ kind: 'stage', stage });
      }}
    />
  );

  const currentStageId = job.status === 'cancelled' ? null : job.currentStageId;
  const renderStageButtons = ({ id }: { id: string }) => {
    const stage = job.stages.find((candidate) => candidate.id === id);
    return stage ? (
      <StageOrderButtons
        stage={stage}
        isCurrent={stage.id === currentStageId}
        isSaving={isSaving}
        onOpenOrder={(picked) => {
          stageOrder.open(picked);
        }}
        onLinkOrder={(picked) => {
          stageOrder.open(picked, 'existing');
        }}
        menu={renderStageMenu(stage)}
      />
    ) : null;
  };

  return (
    <div className="container mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      {backLink}
      <RepairJobHeader
        job={job}
        coverUrl={covers[job.vehicle.id]}
        now={now}
        customerMessage={customerMessage}
        isSaving={isSaving}
        onSharePortal={sharePortal}
        {...(canWriteRecords
          ? {
              onEdit: () => {
                dialogs.details.open(job);
              },
              onPause: dialogs.hold.open,
              onResume: () => {
                void repair.update({ holdReason: null }, 'Reparación reanudada.');
              },
              onCancel: () => {
                void repair.update({ isCancelled: true }, 'Reparación cancelada.');
              },
              onReopen: () => {
                void repair.update({ isCancelled: false }, 'Reparación reabierta.');
              },
              onSaveAsTemplate: () => {
                saveTemplate.open(job);
              },
              ...(canPlan
                ? {
                    onOpenStageOrder: (stage: RepairStage) => {
                      stageOrder.open(stage);
                    },
                  }
                : {}),
            }
          : {})}
        onDelete={
          canDeleteRecords
            ? () => {
                dialogs.remove.ask({ kind: 'repair' });
              }
            : undefined
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle>Etapas</CardTitle>
            {canPlan ? (
              <Button variant="outline" size="sm" onClick={dialogs.stage.openAdd}>
                <PlusIcon />
                Agregar etapa
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            <StageTimeline
              stages={job.stages.map(toShopTimelineStage)}
              currentStageId={currentStageId}
              today={todayCalendarDate(now)}
              currency={currency}
              orderHref={routes.serviceOrder}
              isLateShown
              renderActions={canPlan ? renderStageButtons : undefined}
            />
          </CardContent>
        </Card>
        <div className="flex flex-col gap-4">
          <RepairCostsCard job={job} currency={currency} />
          <VehicleBriefCard
            vehicle={job.vehicle}
            record={vehicleRecord}
            coverUrl={covers[job.vehicle.id]}
          />
          <RepairCustomerCard
            job={job}
            customerMessage={customerMessage}
            onSharePortal={sharePortal}
          />
          {canWriteRecords ? (
            <SaveTemplateCard
              onSave={() => {
                saveTemplate.open(job);
              }}
            />
          ) : null}
        </div>
      </div>

      <RepairDetailsDialog
        formData={dialogs.details.form}
        isSaving={isSaving}
        onFormChange={dialogs.details.setForm}
        onSubmit={() => {
          const form = dialogs.details.form;
          if (form) {
            void repair.update(toRepairJobUpdate(form)).then((isDone) => {
              if (isDone) {
                dialogs.details.close();
              }
            });
          }
        }}
        onClose={dialogs.details.close}
      />

      <HoldDialog
        open={dialogs.hold.isOpen}
        reason={dialogs.hold.reason}
        isSaving={isSaving}
        onReasonChange={dialogs.hold.setReason}
        onSubmit={() => {
          void repair
            .update({ holdReason: dialogs.hold.reason }, 'Reparación pausada.')
            .then((isDone) => {
              if (isDone) {
                dialogs.hold.close();
              }
            });
        }}
        onClose={dialogs.hold.close}
      />

      <StageFormDialog
        open={dialogs.stage.isOpen}
        isEditing={dialogs.stage.editing !== null}
        formData={dialogs.stage.form}
        isSaving={isSaving}
        currency={currency}
        onFormChange={dialogs.stage.setForm}
        onSubmit={() => {
          void handleStageSubmit();
        }}
        onClose={dialogs.stage.close}
      />

      <StageOrderDialog
        stage={stageOrder.stage}
        mode={stageOrder.mode}
        odometerIn={stageOrder.odometerIn}
        isOdometerValid={parseOdometer(stageOrder.odometerIn) !== undefined}
        hasPickedOrder={stageOrder.picked !== null}
        isSaving={isSaving}
        onModeChange={stageOrder.setMode}
        onOdometerChange={stageOrder.setOdometerIn}
        onSubmit={() => {
          void handleStageOrderSubmit();
        }}
        onClose={stageOrder.close}
        orderPicker={
          <SearchPicker
            id="stage-order-existing"
            selected={stageOrder.picked}
            options={orderOptions.options}
            search={orderOptions.search}
            isOpen={isOrderPickerOpen}
            isLoading={orderOptions.isLoading}
            placeholder="Elegí una orden"
            searchPlaceholder="Buscar por número"
            emptyMessage="Este vehículo no tiene órdenes con ese dato."
            onOpenChange={setIsOrderPickerOpen}
            onSearchChange={orderOptions.setSearch}
            onSelect={(option) => {
              stageOrder.setPicked(option);
              setIsOrderPickerOpen(false);
            }}
          />
        }
      />

      <DeleteConfirmationDialog
        open={dialogs.remove.target !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            dialogs.remove.close();
          }
        }}
        entityType={dialogs.remove.target?.kind === 'stage' ? 'etapa' : 'reparación'}
        itemName={
          dialogs.remove.target?.kind === 'stage'
            ? dialogs.remove.target.stage.title
            : `la reparación ${String(job.number)} (${job.title})`
        }
        onConfirm={() => {
          void handleDeleteConfirm();
        }}
        loading={isSaving}
      />

      <SaveTemplateDialog
        open={saveTemplate.isOpen}
        name={saveTemplate.name}
        stageCount={job.stages.filter((stage) => !stage.isSkipped).length}
        isSaving={saveTemplate.isSaving}
        onNameChange={saveTemplate.setName}
        onSubmit={() => {
          void saveTemplate.save(job);
        }}
        onClose={saveTemplate.close}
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
    </div>
  );
}
