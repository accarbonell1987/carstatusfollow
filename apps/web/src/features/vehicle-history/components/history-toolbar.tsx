'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ToggleGroup,
  ToggleGroupItem,
} from '@core/ui';

import {
  historySortLabels,
  timelineKindLabels,
  timelinePeriodLabels,
} from '../vehicle-history.constants';
import type { HistorySort, TimelineKind, TimelinePeriod } from '../vehicle-history.types';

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
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          aria-label="Qué mostrar"
          value={kind}
          onValueChange={(value) => {
            if (value) {
              onKindChange(value as TimelineKind);
            }
          }}
        >
          {Object.entries(timelineKindLabels).map(([value, label]) => (
            <ToggleGroupItem key={value} value={value}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : null}
      <Select
        value={period}
        onValueChange={(value) => {
          onPeriodChange(value as TimelinePeriod);
        }}
      >
        <SelectTrigger className="h-8 w-auto gap-2" aria-label="Desde cuándo">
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
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          aria-label="Ordenar por"
          value={sort}
          onValueChange={(value) => {
            if (value) {
              onSortChange(value as HistorySort);
            }
          }}
        >
          {Object.entries(historySortLabels).map(([value, label]) => (
            <ToggleGroupItem key={value} value={value}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </div>
  );
}
