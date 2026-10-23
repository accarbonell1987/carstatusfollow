'use client';

import { Button, Sheet, SheetContent, SheetTitle, Skeleton } from '@core/ui';
import { HammerIcon, ListChecksIcon, XIcon } from 'lucide-react';
import Link from 'next/link';
import { Suspense, useState } from 'react';

import { RepairJobFormDialog, RepairJobPanel, RepairJobRows } from './components';
import { useRepairJobs, useTemplateOptions } from './hooks';
import {
  isRepairLate,
  matchesQuickFilters,
  NO_QUICK_FILTERS,
  type RepairQuickFilters,
} from './repair-job-list';
import { statusFilterOptions } from './repair-jobs.constants';
import {
  applyTemplate,
  describeRepairForCustomer,
  sortByAttention,
  type RepairJob,
} from './repair-jobs.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePermissions } from '@/hooks/use-permissions';
import { useSearchOptions } from '@/hooks/use-search-options';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import { describeRepairVehicle, routes, todayCalendarDate, useMediaQuery } from '@/shared';
import {
  CrudPageLayout,
  FilterChip,
  ListEmptyState,
  Pagination,
  SearchInput,
  SearchPicker,
  SegmentedControl,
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
  const isLate = (job: RepairJob) => isRepairLate(job, today);
  const [quickFilters, setQuickFilters] = useState<RepairQuickFilters>(NO_QUICK_FILTERS);
  const jobs = sortByAttention(state.items, isLate).filter((job) =>
    matchesQuickFilters(job, quickFilters, today)
  );
  const covers = useVehicleCovers(jobs.map((job) => job.vehicle.id));
  const isWide = useMediaQuery('(min-width: 1024px)');
  // Undefined until the person picks: a wide screen opens the repair that needs looking at.
  const [pickedId, setPickedId] = useState<string | null | undefined>(undefined);
  const selected =
    pickedId === undefined
      ? isWide
        ? (jobs[0] ?? null)
        : null
      : (jobs.find((job) => job.id === pickedId) ?? null);
  const panel = selected ? (
    <RepairJobPanel
      job={selected}
      currency={profile.shop.currency}
      now={now}
      customerMessage={describeRepairForCustomer(selected, profile.shop.name)}
      onClose={() => {
        setPickedId(null);
      }}
    />
  ) : null;
  const isFiltered =
    state.search.trim() !== '' || quickFilters.isLateOnly || quickFilters.isOutsideOnly;

  return (
    <>
      <CrudPageLayout
        icon={<HammerIcon className="h-8 w-8" />}
        title="Reparaciones"
        description="Trabajos largos por etapas: cada etapa con su orden. Tocá una para ver su avance."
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
        isBare
        searchInput={
          <>
            <SearchInput
              className="basis-full sm:basis-auto"
              value={state.search}
              onChange={actions.setSearch}
              placeholder="Número, patente, vehículo, cliente o trabajo"
              label="Buscar reparaciones"
            />
            <SegmentedControl
              label="Filtrar por estado"
              value={status}
              options={statusFilterOptions}
              onChange={changeStatusFilter}
              className="max-w-full overflow-x-auto"
            />
            <FilterChip
              isOn={quickFilters.isLateOnly}
              onChange={(isOn) => {
                setQuickFilters({ ...quickFilters, isLateOnly: isOn });
              }}
            >
              Atrasadas
            </FilterChip>
            <FilterChip
              isOn={quickFilters.isOutsideOnly}
              onChange={(isOn) => {
                setQuickFilters({ ...quickFilters, isOutsideOnly: isOn });
              }}
            >
              Afuera del taller
            </FilterChip>
          </>
        }
        aside={isWide ? (panel ?? undefined) : undefined}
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
          <div className="bg-primary/5 mb-2 flex items-center justify-between gap-4 rounded-lg border px-4 py-2 text-sm">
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
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-18 rounded-lg" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <ListEmptyState
            isFiltered={isFiltered}
            illustration="repairs"
            title="No hay reparaciones acá"
            description="Cuando un vehículo necesite un trabajo de varios pasos, abrí una reparación y cargale las etapas."
          />
        ) : (
          <RepairJobRows
            jobs={jobs}
            covers={covers}
            selectedId={selected?.id ?? null}
            isLate={isLate}
            onSelect={(job) => {
              setPickedId(job.id === selected?.id ? null : job.id);
            }}
          />
        )}
      </CrudPageLayout>

      <Sheet
        open={!isWide && panel !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setPickedId(null);
          }
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto p-0 sm:max-w-md [&>button]:hidden"
        >
          <SheetTitle className="sr-only">
            {selected ? `Reparación ${String(selected.number)}` : 'Reparación'}
          </SheetTitle>
          {panel}
        </SheetContent>
      </Sheet>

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
