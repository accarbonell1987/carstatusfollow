'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui';

import {
  historySortLabels,
  timelineKindLabels,
  timelinePeriodLabels,
} from '../vehicle-history.constants';
import type { HistorySort, TimelineKind, TimelinePeriod } from '../vehicle-history.types';

import { SegmentedControl } from '@/shared/components';

const kindOptions = (Object.keys(timelineKindLabels) as TimelineKind[]).map((value) => ({
  value,
  label: timelineKindLabels[value],
}));

const sortOptions = (Object.keys(historySortLabels) as HistorySort[]).map((value) => ({
  value,
  label: historySortLabels[value],
}));

interface HistoryToolbarProps {
  kind: TimelineKind;
  period: TimelinePeriod;
  sort: HistorySort;
  /** Without repairs in the plan there is nothing to choose between. */
  hasRepairs: boolean;
  onKindChange: (kind: TimelineKind) => void;
  onPeriodChange: (period: TimelinePeriod) => void;
  onSortChange: (sort: HistorySort) => void;
}

/** What the tree shows (orders, repairs or both), how far back, and how it is grouped. */
export function HistoryToolbar({
  kind,
  period,
  sort,
  hasRepairs,
  onKindChange,
  onPeriodChange,
  onSortChange,
}: HistoryToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {hasRepairs ? (
        <SegmentedControl
          label="Qué mostrar"
          value={kind}
          options={kindOptions}
          onChange={onKindChange}
        />
      ) : null}
      <Select
        value={period}
        onValueChange={(value) => {
          onPeriodChange(value as TimelinePeriod);
        }}
      >
        <SelectTrigger className="w-auto gap-2" aria-label="Desde cuándo">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(timelinePeriodLabels).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex items-center gap-2 sm:ml-auto">
        <span className="text-muted-foreground text-sm">Ordenar por</span>
        <SegmentedControl
          label="Ordenar por"
          value={sort}
          options={sortOptions}
          onChange={onSortChange}
        />
      </div>
    </div>
  );
}
