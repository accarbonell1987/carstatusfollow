'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { ListChecksIcon, PlusIcon } from 'lucide-react';

import {
  MaintenanceViewSwitch,
  ReminderSettingsCard,
  RuleFormDialog,
  RulesTable,
} from './components';
import { useMaintenanceRules, useMaintenanceSettings } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { useStarterCatalog } from '@/hooks/use-starter-catalog';
import { DeleteConfirmationDialog, StarterCatalogButton } from '@/shared/components';

/** How often each service comes back, and how early the shop wants to call. */
export function MaintenancePlansPage() {
  const plans = useMaintenanceRules();
  const settings = useMaintenanceSettings();
  const { canConfigureMaintenance, canEditCatalog } = usePermissions();
  const starterCatalog = useStarterCatalog({ onLoaded: plans.reload });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ListChecksIcon className="text-primary h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Planes de mantenimiento
            </h1>
            <p className="text-muted-foreground text-sm">
              Cada cuánto vuelve cada service. Se aplican al terminar una orden.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MaintenanceViewSwitch active="plans" />
          {canEditCatalog ? <StarterCatalogButton {...starterCatalog} /> : null}
          {canConfigureMaintenance ? (
            <Button onClick={plans.openCreate}>
              <PlusIcon className="mr-2 h-4 w-4" />
              Nuevo plan
            </Button>
          ) : null}
        </div>
      </div>

      {plans.loadError ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription className="flex items-center justify-between gap-4">
            {plans.loadError}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void plans.reload();
              }}
            >
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="mb-6 rounded-lg border">
        <RulesTable
          rules={plans.rules}
          isLoading={plans.isLoading}
          isSaving={plans.isSaving}
          onEdit={canConfigureMaintenance ? plans.openEdit : undefined}
          onDelete={canConfigureMaintenance ? plans.openDelete : undefined}
          onToggleActive={
            canConfigureMaintenance
              ? (rule) => {
                  void plans.toggleActive(rule);
                }
              : undefined
          }
        />
      </div>

      {settings.formData ? (
        <ReminderSettingsCard
          formData={settings.formData}
          isValid={settings.isValid}
          isSaving={settings.isSaving}
          onFormChange={canConfigureMaintenance ? settings.setFormData : undefined}
          onSubmit={() => {
            void settings.save();
          }}
        />
      ) : null}

      <RuleFormDialog
        open={plans.isFormOpen}
        isEditing={plans.isEditing}
        formData={plans.formData}
        serviceTypes={plans.serviceTypeOptions}
        isSaving={plans.isSaving}
        onFormChange={plans.setFormData}
        onSubmit={() => {
          void plans.save();
        }}
        onClose={plans.closeDialogs}
      />

      <DeleteConfirmationDialog
        open={plans.deleting !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            plans.closeDialogs();
          }
        }}
        entityType="plan"
        itemName={plans.deleting?.serviceType.name ?? ''}
        onConfirm={() => {
          void plans.remove();
        }}
        loading={plans.isSaving}
      />
    </div>
  );
}
