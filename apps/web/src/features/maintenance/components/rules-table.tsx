import { Button, Switch } from '@core/ui';
import { PencilIcon, TrashIcon } from 'lucide-react';

import { describeInterval, type MaintenanceRule } from '../maintenance.types';

import { vehicleTypeLabels } from '@/shared';
import { DataTable, StatusBadge, type DataTableColumn } from '@/shared/components';

interface RulesTableProps {
  rules: MaintenanceRule[];
  isLoading: boolean;
  isSaving: boolean;
  /** Without these the table is read-only: only the owner edits plans. */
  onEdit?: ((rule: MaintenanceRule) => void) | undefined;
  onDelete?: ((rule: MaintenanceRule) => void) | undefined;
  onToggleActive?: ((rule: MaintenanceRule) => void) | undefined;
}

export function RulesTable({
  rules,
  isLoading,
  isSaving,
  onEdit,
  onDelete,
  onToggleActive,
}: RulesTableProps) {
  const columns: DataTableColumn<MaintenanceRule>[] = [
    {
      key: 'service',
      header: 'Service',
      render: (rule) => <span className="font-medium">{rule.serviceType.name}</span>,
    },
    {
      key: 'vehicleType',
      header: 'Vehículos',
      render: (rule) =>
        rule.vehicleType ? (
          vehicleTypeLabels[rule.vehicleType]
        ) : (
          <span className="text-muted-foreground">Todos</span>
        ),
    },
    {
      key: 'interval',
      header: 'Frecuencia',
      render: (rule) => describeInterval(rule),
    },
    {
      key: 'active',
      header: 'Activo',
      width: 'w-24',
      render: (rule) =>
        onToggleActive ? (
          <Switch
            checked={rule.active}
            disabled={isSaving}
            onCheckedChange={() => {
              onToggleActive(rule);
            }}
            aria-label={`${rule.active ? 'Pausar' : 'Activar'} el plan de ${rule.serviceType.name}`}
          />
        ) : (
          <StatusBadge tone={rule.active ? 'success' : 'muted'}>
            {rule.active ? 'Activo' : 'Pausado'}
          </StatusBadge>
        ),
    },
  ];

  if (onEdit || onDelete) {
    columns.push({
      key: 'actions',
      header: '',
      width: 'w-24',
      align: 'right',
      render: (rule) => (
        <div className="flex justify-end gap-1">
          {onEdit ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => {
                onEdit(rule);
              }}
              aria-label={`Editar el plan de ${rule.serviceType.name}`}
            >
              <PencilIcon className="h-4 w-4" />
            </Button>
          ) : null}
          {onDelete ? (
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive h-8 w-8"
              onClick={() => {
                onDelete(rule);
              }}
              aria-label={`Borrar el plan de ${rule.serviceType.name}`}
            >
              <TrashIcon className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      ),
    });
  }

  return (
    <DataTable
      items={rules}
      columns={columns}
      getRowKey={(rule) => rule.id}
      loading={isLoading}
      emptyMessage="Todavía no hay planes. Creá uno para que el taller sepa cuándo vuelve cada vehículo."
    />
  );
}
