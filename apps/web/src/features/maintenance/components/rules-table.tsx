import { Switch } from '@core/ui';
import { PencilIcon, TrashIcon } from 'lucide-react';

import { describeInterval, type MaintenanceRule } from '../maintenance.types';

import { vehicleTypeLabels } from '@/shared';
import {
  DataTable,
  EmptyState,
  pickRowActions,
  StatusBadge,
  type DataTableColumn,
  type DataTableRowAction,
} from '@/shared/components';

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
      mobile: 'title',
      render: (rule) => <span className="font-medium">{rule.serviceType.name}</span>,
    },
    {
      key: 'vehicleType',
      header: 'Vehículos',
      mobile: 'detail',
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
      mobile: 'detail',
      render: (rule) => describeInterval(rule),
    },
    {
      key: 'active',
      header: 'Activo',
      mobile: 'aside',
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

  const getRowActions = (rule: MaintenanceRule): DataTableRowAction[] =>
    pickRowActions(
      onEdit
        ? {
            key: 'edit',
            label: 'Editar',
            icon: PencilIcon,
            onSelect: () => {
              onEdit(rule);
            },
          }
        : null,
      onDelete
        ? {
            key: 'delete',
            label: 'Borrar',
            icon: TrashIcon,
            isDestructive: true,
            onSelect: () => {
              onDelete(rule);
            },
          }
        : null
    );

  return (
    <DataTable
      items={rules}
      columns={columns}
      getRowKey={(rule) => rule.id}
      getRowLabel={(rule) => rule.serviceType.name}
      rowActions={onEdit || onDelete ? getRowActions : undefined}
      loading={isLoading}
      empty={
        <EmptyState
          illustration="calendar"
          title="Todavía no hay planes"
          description="Creá uno para que el taller sepa cuándo vuelve cada vehículo."
        />
      }
    />
  );
}
