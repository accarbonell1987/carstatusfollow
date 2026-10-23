'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Button,
} from '@core/ui';
import { HammerIcon, ListChecksIcon, XIcon } from 'lucide-react';
import Link from 'next/link';
import { Suspense, useState } from 'react';

import { RepairJobCard, RepairJobFormDialog } from './components';
import { useRepairJobs, useTemplateOptions } from './hooks';
import { statusFilterOptions, type RepairStatusFilter } from './repair-jobs.constants';
import { applyTemplate, sortByAttention, type RepairJob } from './repair-jobs.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePermissions } from '@/hooks/use-permissions';
import { useSearchOptions } from '@/hooks/use-search-options';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { describeRepairVehicle, isStageLate, routes, todayCalendarDate } from '@/shared';
import {
  CrudPageLayout,
  ListEmptyState,
  Pagination,
  SearchInput,
  SearchPicker,
} from '@/shared/components';
import type { Vehicle } from '@/types/entities';

const toVehicleOption = (vehicle: Vehicle) => ({
  id: vehicle.id,
  label: describeRepairVehicle(vehicle),
  detail: vehicle.customer.name,
});

/** Suspense: the list reads its vehicle filter from the URL. */
export function RepairJobsPage() {
  return (
    <Suspense>
      <RepairJobsList />
    </Suspense>
  );
}

function RepairJobsList() {
  const {
    state,
    loadError,
    actions,
    save,
    isSaving,
    status,
    changeStatusFilter,
    openCreate,
    vehicleId,
  } = useRepairJobs();
  const { canWriteRecords } = usePermissions();
  const { profile } = useStaffSession();
  const { vehicles } = useDomainServices();
  const [isVehiclePickerOpen, setIsVehiclePickerOpen] = useState(false);
  const vehicleOptions = useSearchOptions(vehicles, toVehicleOption, isVehiclePickerOpen);
  const templates = useTemplateOptions(state.createOpen);
  // One "now" per visit, so every card counts days the same way.
  const [now] = useState(() => new Date());
  const today = todayCalendarDate(now);
  const isLate = (job: RepairJob) =>
    job.stages.some((stage) => stage.id === job.currentStageId && isStageLate(stage, today));
  const jobs = sortByAttention(state.items, isLate);
  const covers = useVehicleCovers(jobs.map((job) => job.vehicle.id));

  return (
    <>
      <CrudPageLayout
        icon={<HammerIcon className="h-8 w-8" />}
        title="Reparaciones"
        description="Trabajos largos divididos en etapas, cada una con su orden. El cliente sigue el avance desde el portal."
        total={state.total}
        countLabel={state.total === 1 ? 'reparación' : 'reparaciones'}
        createLabel="Nueva reparación"
        onCreateClick={
          canWriteRecords
            ? () => {
                void openCreate();
              }
            : undefined
        }
        headerActions={
          <Button variant="outline" asChild>
            <Link href={routes.repairTemplates}>
              <ListChecksIcon />
              Plantillas
            </Link>
          </Button>
        }
        error={loadError}
        onClearError={actions.clearError}
        searchInput={
          // On a phone the search takes its own row and the filter shares the next with the count.
          <div className="contents sm:flex sm:flex-1 sm:flex-wrap sm:gap-2">
            <SearchInput
              className="basis-full sm:basis-auto"
              value={state.search}
              onChange={actions.setSearch}
              placeholder="Número, patente, vehículo, cliente o trabajo"
              label="Buscar reparaciones"
            />
            <Select
              value={status}
              onValueChange={(value) => {
                changeStatusFilter(value as RepairStatusFilter);
              }}
            >
              <SelectTrigger
                className="flex-1 sm:w-44 sm:flex-none"
                aria-label="Filtrar por estado"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusFilterOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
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
        {vehicleId ? (
          <div className="bg-primary/5 flex items-center justify-between gap-4 border-b px-4 py-2 text-sm">
            <span>
              Reparaciones de{' '}
              <strong>{jobs[0] ? describeRepairVehicle(jobs[0].vehicle) : 'este vehículo'}</strong>
            </span>
            <Button variant="ghost" size="sm" asChild>
              <Link href={routes.repairJobs}>
                <XIcon />
                Ver todas
              </Link>
            </Button>
          </div>
        ) : null}
        {state.loading && jobs.length === 0 ? (
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-60 rounded-xl" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <ListEmptyState
            isFiltered={state.search.trim() !== ''}
            illustration="repairs"
            title="No hay reparaciones acá"
            description="Cuando un vehículo necesite un trabajo de varios pasos, abrí una reparación y cargale las etapas."
          />
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {jobs.map((job, index) => (
              <RepairJobCard
                key={job.id}
                job={job}
                coverUrl={covers[job.vehicle.id]}
                currency={profile.shop.currency}
                now={now}
                isLate={isLate(job)}
                isHighlighted={index === 0 && (job.status === 'active' || job.status === 'on_hold')}
              />
            ))}
          </div>
        )}
      </CrudPageLayout>

      <RepairJobFormDialog
        open={state.createOpen}
        formData={state.formData}
        isSaving={isSaving}
        currency={profile.shop.currency}
        onFormChange={actions.setFormData}
        onSubmit={() => {
          void save();
        }}
        onClose={actions.closeDialogs}
        templates={templates}
        onTemplatePick={(template) => {
          actions.setFormData(applyTemplate(state.formData, template));
        }}
        vehiclePicker={
          <SearchPicker
            id="repair-vehicle"
            selected={state.formData.vehicle}
            options={vehicleOptions.options}
            search={vehicleOptions.search}
            isOpen={isVehiclePickerOpen}
            isLoading={vehicleOptions.isLoading}
            placeholder="Elegí un vehículo"
            searchPlaceholder="Buscar por patente, marca o dueño"
            emptyMessage="No hay vehículos con ese dato."
            onOpenChange={setIsVehiclePickerOpen}
            onSearchChange={vehicleOptions.setSearch}
            onSelect={(vehicle) => {
              actions.setFormData({ ...state.formData, vehicle });
              setIsVehiclePickerOpen(false);
            }}
          />
        }
      />
    </>
  );
}
