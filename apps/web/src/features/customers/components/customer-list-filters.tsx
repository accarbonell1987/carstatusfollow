import { Toggle, ToggleGroup, ToggleGroupItem } from '@core/ui';

import {
  customerKindFilterLabels,
  customerQuickFilterLabels,
  type CustomerKindFilter,
  type CustomerListFilters,
  type CustomerQuickFilter,
} from '../customer-list';

interface CustomerListFiltersBarProps {
  filters: CustomerListFilters;
  onChange: (filters: CustomerListFilters) => void;
  /** "Sin portal" only means something when the plan includes the portal. */
  canFilterPortal: boolean;
}

const kinds: CustomerKindFilter[] = ['all', 'person', 'company'];

/** Personas / Empresas and the quick filters as chips. */
export function CustomerListFiltersBar({
  filters,
  onChange,
  canFilterPortal,
}: CustomerListFiltersBarProps) {
  const quickFilters: CustomerQuickFilter[] = canFilterPortal
    ? ['inShop', 'noEmailNotices', 'noPortal']
    : ['inShop', 'noEmailNotices'];

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={filters.kind}
        onValueChange={(value) => {
          if (value === 'all' || value === 'person' || value === 'company') {
            onChange({ ...filters, kind: value });
          }
        }}
        aria-label="Tipo de cliente"
      >
        {kinds.map((kind) => (
          <ToggleGroupItem key={kind} value={kind} className="px-3">
            {customerKindFilterLabels[kind]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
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
          {customerQuickFilterLabels[key]}
        </Toggle>
      ))}
    </div>
  );
}
