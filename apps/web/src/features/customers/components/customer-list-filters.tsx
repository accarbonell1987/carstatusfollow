import {
  customerKindFilterLabels,
  customerQuickFilterLabels,
  type CustomerKindFilter,
  type CustomerListFilters,
  type CustomerQuickFilter,
} from '../customer-list';

import { FilterChip, SegmentedControl } from '@/shared/components';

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
    <>
      <SegmentedControl
        label="Tipo de cliente"
        value={filters.kind}
        options={kinds.map((kind) => ({ value: kind, label: customerKindFilterLabels[kind] }))}
        onChange={(kind) => {
          onChange({ ...filters, kind });
        }}
      />
      {quickFilters.map((key) => (
        <FilterChip
          key={key}
          isOn={filters[key]}
          onChange={(isOn) => {
            onChange({ ...filters, [key]: isOn });
          }}
        >
          {customerQuickFilterLabels[key]}
        </FilterChip>
      ))}
    </>
  );
}
