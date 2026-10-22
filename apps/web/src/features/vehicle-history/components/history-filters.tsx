'use client';

import {
  Button,
  Field,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@core/ui';

import { lastVisitLabels } from '../vehicle-history.constants';
import type { HistoryFiltersForm, LastVisitWindow } from '../vehicle-history.types';

import { vehicleTypeLabels } from '@/shared';
import { NumberInput } from '@/shared/components';
import type { VehicleType } from '@/types/entities';

interface HistoryFiltersProps {
  filters: HistoryFiltersForm;
  activeCount: number;
  onChange: (filters: HistoryFiltersForm) => void;
  onClear: () => void;
}

const ALL_TYPES = 'all';

/** Type, year, odometer and last visit: each one narrows the vehicle list. */
export function HistoryFilters({ filters, activeCount, onChange, onClear }: HistoryFiltersProps) {
  // Years go without thousands dots ("2016", not "2.016"); kilometers with them.
  const renderBound = (
    key: 'yearMin' | 'yearMax' | 'odometerMin' | 'odometerMax',
    label: string,
    placeholder: string,
    id?: string
  ) =>
    key.startsWith('year') ? (
      <Input
        id={id}
        inputMode="numeric"
        maxLength={4}
        aria-label={label}
        placeholder={placeholder}
        value={filters[key]}
        onChange={(event) => {
          onChange({ ...filters, [key]: event.target.value });
        }}
      />
    ) : (
      <NumberInput
        id={id}
        aria-label={label}
        placeholder={placeholder}
        value={filters[key]}
        onChange={(value) => {
          onChange({ ...filters, [key]: value });
        }}
      />
    );

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field>
        <FieldLabel htmlFor="history-type">Tipo</FieldLabel>
        <Select
          value={filters.type}
          onValueChange={(value) => {
            onChange({ ...filters, type: value as VehicleType | typeof ALL_TYPES });
          }}
        >
          <SelectTrigger id="history-type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_TYPES}>Todos</SelectItem>
            {Object.entries(vehicleTypeLabels).map(([type, label]) => (
              <SelectItem key={type} value={type}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="history-yearMin">Año</FieldLabel>
        <div className="flex items-center gap-2">
          {renderBound('yearMin', 'Año desde', 'Desde', 'history-yearMin')}
          {renderBound('yearMax', 'Año hasta', 'Hasta')}
        </div>
      </Field>
      <Field>
        <FieldLabel htmlFor="history-odometerMin">Kilometraje</FieldLabel>
        <div className="flex items-center gap-2">
          {renderBound('odometerMin', 'Kilometraje desde', 'Desde', 'history-odometerMin')}
          {renderBound('odometerMax', 'Kilometraje hasta', 'Hasta')}
        </div>
      </Field>
      <Field>
        <FieldLabel htmlFor="history-last-visit">Última visita</FieldLabel>
        <Select
          value={filters.lastVisit}
          onValueChange={(value) => {
            onChange({ ...filters, lastVisit: value as LastVisitWindow });
          }}
        >
          <SelectTrigger id="history-last-visit">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(lastVisitLabels).map(([window, label]) => (
              <SelectItem key={window} value={window}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {activeCount > 0 ? (
        <Button
          variant="ghost"
          className="self-end sm:col-span-2 lg:col-span-4 lg:justify-self-start"
          onClick={onClear}
        >
          Limpiar filtros ({activeCount})
        </Button>
      ) : null}
    </div>
  );
}
