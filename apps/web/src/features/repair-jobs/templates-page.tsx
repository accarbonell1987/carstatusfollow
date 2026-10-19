'use client';

import { Button, Empty, EmptyDescription, EmptyHeader, EmptyTitle, Skeleton } from '@core/ui';
import { ArrowLeftIcon, ListChecksIcon } from 'lucide-react';
import Link from 'next/link';

import { RepairTemplateCard, RepairTemplateFormDialog } from './components';
import { useRepairTemplates } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { useStaffSession } from '@/hooks/use-staff-session';
import { useStarterCatalog } from '@/hooks/use-starter-catalog';
import { routes } from '@/shared';
import {
  CrudPageLayout,
  DeleteConfirmationDialog,
  Pagination,
  SearchInput,
  StarterCatalogButton,
} from '@/shared/components';

/** The plans of stages the shop starts repairs from, like "Cigüeñal fundido". */
export function RepairTemplatesPage() {
  const { state, loadError, actions, save, remove, isSaving } = useRepairTemplates();
  const { canWriteRecords, canEditCatalog } = usePermissions();
  const { profile } = useStaffSession();
  const starterCatalog = useStarterCatalog({ onLoaded: actions.refresh });

  return (
    <>
      <CrudPageLayout
        icon={<ListChecksIcon className="h-8 w-8" />}
        title="Plantillas de reparación"
        description="Las etapas de los trabajos que hacés seguido. Al abrir una reparación elegís la plantilla y arranca con sus etapas."
        total={state.total}
        countLabel={state.total === 1 ? 'plantilla' : 'plantillas'}
        createLabel="Nueva plantilla"
        onCreateClick={canWriteRecords ? actions.openCreate : undefined}
        headerActions={
          <>
            <Button variant="outline" asChild>
              <Link href={routes.repairJobs}>
                <ArrowLeftIcon />
                Reparaciones
              </Link>
            </Button>
            {canEditCatalog ? <StarterCatalogButton {...starterCatalog} /> : null}
          </>
        }
        error={loadError}
        onClearError={actions.clearError}
        searchInput={
          <SearchInput
            value={state.search}
            onChange={actions.setSearch}
            placeholder="Nombre o etapa"
            label="Buscar plantillas"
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
        {state.loading && state.items.length === 0 ? (
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-56 rounded-xl" />
            ))}
          </div>
        ) : state.items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Todavía no hay plantillas</EmptyTitle>
              <EmptyDescription>
                Creá una acá, cargá las del catálogo sugerido o, desde una reparación ya cargada,
                usá «Guardar como plantilla» en el menú de acciones.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {state.items.map((template) => (
              <RepairTemplateCard
                key={template.id}
                template={template}
                currency={profile.shop.currency}
                onEdit={canWriteRecords ? actions.openEdit : undefined}
                onDelete={canWriteRecords ? actions.openDelete : undefined}
              />
            ))}
          </div>
        )}
      </CrudPageLayout>

      <RepairTemplateFormDialog
        open={state.createOpen || state.editOpen}
        isEditing={state.editOpen}
        formData={state.formData}
        isSaving={isSaving}
        currency={profile.shop.currency}
        onFormChange={actions.setFormData}
        onSubmit={() => {
          void save();
        }}
        onClose={actions.closeDialogs}
      />

      <DeleteConfirmationDialog
        open={state.deleteOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            actions.closeDialogs();
          }
        }}
        entityType="plantilla"
        itemName={state.selectedItem?.name ?? ''}
        onConfirm={() => {
          void remove();
        }}
        loading={isSaving}
      />
    </>
  );
}
