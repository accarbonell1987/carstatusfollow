import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
} from '@core/ui';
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

interface VehicleListFiltersProps {
  filters: VehicleListFilters;
  onChange: (filters: VehicleListFilters) => void;
  view: VehicleListView;
  onViewChange: (view: VehicleListView) => void;
  /** "Service por vencer" reads the maintenance reminders: only with them in the plan. */
  canFilterServiceDue: boolean;
}

/** Type, the quick filters as chips, and Lista / Fotos. */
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
    <div className="flex w-full flex-wrap items-center gap-2">
      <Select
        value={filters.type}
        onValueChange={(value) => {
          onChange({ ...filters, type: value as VehicleTypeFilter });
        }}
      >
        <SelectTrigger className="sm:w-44" aria-label="Filtrar por tipo">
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
        <Toggle
          key={key}
          variant="outline"
          size="sm"
          className="data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-primary rounded-full px-3"
          pressed={filters[key]}
          onPressedChange={(pressed) => {
            onChange({ ...filters, [key]: pressed });
          }}
        >
          {quickFilterLabels[key]}
        </Toggle>
      ))}
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        className="ml-auto"
        value={view}
        onValueChange={(value) => {
          if (value === 'list' || value === 'photos') {
            onViewChange(value);
          }
        }}
        aria-label="Vista"
      >
        <ToggleGroupItem value="list" aria-label="Lista">
          <ListIcon />
          Lista
        </ToggleGroupItem>
        <ToggleGroupItem value="photos" aria-label="Fotos">
          <ImageIcon />
          Fotos
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
