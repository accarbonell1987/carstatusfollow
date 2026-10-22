'use client';

import { ToggleGroup, ToggleGroupItem } from '@core/ui';

import { timelineKindLabels, timelinePeriodLabels } from '../vehicle-history.constants';
import type { TimelineKind, TimelinePeriod } from '../vehicle-history.types';

interface TimelineFiltersProps {
  kind: TimelineKind;
  period: TimelinePeriod;
  /** Without repairs in the plan there is nothing to choose between. */
  hasRepairs: boolean;
  onKindChange: (kind: TimelineKind) => void;
  onPeriodChange: (period: TimelinePeriod) => void;
}

/** What the timeline shows: orders, repairs or both, and how far back. */
export function TimelineFilters({
  kind,
  period,
  hasRepairs,
  onKindChange,
  onPeriodChange,
}: TimelineFiltersProps) {
  return (
    <div className="flex flex-wrap gap-2">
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
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        aria-label="Desde cuándo"
        value={period}
        onValueChange={(value) => {
          if (value) {
            onPeriodChange(value as TimelinePeriod);
          }
        }}
      >
        {Object.entries(timelinePeriodLabels).map(([value, label]) => (
          <ToggleGroupItem key={value} value={value}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
