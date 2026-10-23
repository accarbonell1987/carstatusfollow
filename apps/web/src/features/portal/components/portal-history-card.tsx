'use client';

import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { ChevronDownIcon, ChevronRightIcon, HammerIcon, WrenchIcon } from 'lucide-react';
import { useState } from 'react';

import {
  describePortalVisit,
  describePortalVisitDetail,
  VISITS_SHOWN,
  type PortalKmRuler,
  type PortalVisit,
} from '../portal-history';
import { formatDate, formatOdometer } from '../portal.types';

import { PortalKmRulerView } from './portal-km-ruler';

import { formatMoney } from '@/shared';
import { EmptyState } from '@/shared/components';
import type { UsageUnit } from '@/types/entities';

interface PortalHistoryCardProps {
  visits: PortalVisit[];
  ruler: PortalKmRuler | null;
  currency: string;
  usageUnit: UsageUnit;
  onOpen: (visit: PortalVisit) => void;
}

/** What was done before: the visits along the odometer, then one row per visit, newest first. */
export function PortalHistoryCard({
  visits,
  ruler,
  currency,
  usageUnit,
  onOpen,
}: PortalHistoryCardProps) {
  const [isShowingAll, setIsShowingAll] = useState(false);
  const shown = isShowingAll ? visits : visits.slice(0, VISITS_SHOWN);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Historial</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {visits.length === 0 ? (
          <EmptyState illustration="car-ready" title="Todavía no hay visitas terminadas" />
        ) : (
          <>
            {ruler ? (
              <PortalKmRulerView
                ruler={ruler}
                usageUnit={usageUnit}
                onSelect={(key) => {
                  const visit = visits.find((candidate) => candidate.key === key);
                  if (visit) {
                    onOpen(visit);
                  }
                }}
              />
            ) : null}
            <ul className="flex flex-col divide-y">
              {shown.map((visit) => (
                <li key={visit.key}>
                  <VisitRow
                    visit={visit}
                    currency={currency}
                    usageUnit={usageUnit}
                    onOpen={onOpen}
                  />
                </li>
              ))}
            </ul>
            {visits.length > VISITS_SHOWN && !isShowingAll ? (
              <Button
                variant="ghost"
                size="sm"
                className="self-start"
                onClick={() => {
                  setIsShowingAll(true);
                }}
              >
                <ChevronDownIcon />
                Ver las {visits.length} visitas
              </Button>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function VisitRow({
  visit,
  currency,
  usageUnit,
  onOpen,
}: Pick<PortalHistoryCardProps, 'currency' | 'usageUnit' | 'onOpen'> & { visit: PortalVisit }) {
  const Icon = visit.kind === 'repair' ? HammerIcon : WrenchIcon;
  const detail = describePortalVisitDetail(visit);
  const amount = visit.kind === 'order' ? visit.order.total : (visit.repair.costs?.spent ?? null);
  const facts = [formatDate(visit.date), amount ? formatMoney(amount, currency) : null].filter(
    Boolean
  );

  return (
    <button
      type="button"
      className="hover:bg-muted/50 flex w-full items-center gap-3 rounded-md py-3 text-left focus-visible:outline-2"
      onClick={() => {
        onOpen(visit);
      }}
    >
      <span className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md">
        <Icon className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold">{describePortalVisit(visit)}</span>
        {detail ? <span className="text-muted-foreground truncate text-xs">{detail}</span> : null}
      </span>
      <span className="flex shrink-0 flex-col items-end">
        {visit.km !== null ? (
          <span className="text-sm font-semibold">{formatOdometer(visit.km, usageUnit)}</span>
        ) : null}
        <span className="text-muted-foreground text-xs">{facts.join(' · ')}</span>
      </span>
      <ChevronRightIcon className="text-muted-foreground size-4 shrink-0" />
    </button>
  );
}
