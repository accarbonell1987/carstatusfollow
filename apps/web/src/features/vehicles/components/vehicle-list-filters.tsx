import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui';
import { ImageIcon, ListIcon } from 'lucide-react';

import {
  quickFilterLabels,
  type VehicleListFilters,
  type VehicleListView,
  type VehicleQuickFilter,
  type VehicleTypeFilter,
} from '../vehicle-list';
import { vehicleTypeLabels } from '../vehicles.constants';
import type { VehicleType } from '../vehicles.types';

import { FilterChip, SegmentedControl } from '@/shared/components';

const viewOptions = [
  {
    value: 'list' as const,
    label: (
      <>
        <ListIcon />
        Lista
      </>
    ),
  },
  {
    value: 'photos' as const,
    label: (
      <>
        <ImageIcon />
        Fotos
      </>
    ),
  },
];

interface VehicleListFiltersProps {
  filters: VehicleListFilters;
  onChange: (filters: VehicleListFilters) => void;
  view: VehicleListView;
  onViewChange: (view: VehicleListView) => void;
  /** "Service por vencer" reads the maintenance reminders: only with them in the plan. */
  canFilterServiceDue: boolean;
}

/** Type, the quick filters as chips, and Lista / Fotos at the end of the same row. */
export function VehicleListFiltersBar({
  filters,
  onChange,
  view,
  onViewChange,
  canFilterServiceDue,
}: VehicleListFiltersProps) {
  const quickFilters: VehicleQuickFilter[] = canFilterServiceDue
    ? ['inShop', 'serviceDue', 'idle']
    : ['inShop', 'idle'];

  return (
    <>
      <Select
        value={filters.type}
        onValueChange={(value) => {
          onChange({ ...filters, type: value as VehicleTypeFilter });
        }}
      >
        <SelectTrigger className="w-auto gap-2" aria-label="Filtrar por tipo">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos los tipos</SelectItem>
          {(Object.keys(vehicleTypeLabels) as VehicleType[]).map((type) => (
            <SelectItem key={type} value={type}>
              {vehicleTypeLabels[type]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {quickFilters.map((key) => (
        <FilterChip
          key={key}
          isOn={filters[key]}
          onChange={(isOn) => {
            onChange({ ...filters, [key]: isOn });
          }}
        >
          {quickFilterLabels[key]}
        </FilterChip>
      ))}
      <SegmentedControl
        label="Vista"
        className="ml-auto"
        value={view}
        options={viewOptions}
        onChange={onViewChange}
      />
    </>
  );
}
