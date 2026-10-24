'use client';

import { Button, cn } from '@core/ui';
import { ChevronRightIcon, ClipboardListIcon, HammerIcon } from 'lucide-react';
import { useState } from 'react';

import {
  describeVisitDetail,
  describeVisitTitle,
  type HistoryVisit,
  type VisitGroup,
} from '../history-tree';

import { formatMoney, orderStatusLabels, orderStatusTones, repairStatusTones } from '@/shared';
import { NomenclatorText, StatusBadge } from '@/shared/components';

const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' });
const numberFormat = new Intl.NumberFormat('es-AR');

interface VisitTreeProps {
  groups: VisitGroup[];
  selectedKey: string | null;
  currency: string;
  onSelect: (visit: HistoryVisit) => void;
}

/** The visits in branches (year, km or kind); each opens to show its items or stages. */
export function VisitTree({ groups, selectedKey, currency, onSelect }: VisitTreeProps) {
  const [openKeys, setOpenKeys] = useState<ReadonlySet<string>>(new Set());

  const toggle = (key: string) => {
    setOpenKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section key={group.key} className="flex flex-col gap-2">
          <h3 className="flex items-baseline justify-between gap-2 border-b pb-1 text-sm font-semibold">
            {group.label}
            <span className="text-muted-foreground text-xs font-normal">
              {group.visits.length === 1 ? '1 visita' : `${String(group.visits.length)} visitas`}
            </span>
          </h3>
          <ul className="flex flex-col gap-2">
            {group.visits.map((visit) => (
              <VisitRow
                key={visit.key}
                visit={visit}
                currency={currency}
                isSelected={visit.key === selectedKey}
                isOpen={openKeys.has(visit.key)}
                onToggle={() => {
                  toggle(visit.key);
                }}
                onSelect={() => {
                  onSelect(visit);
                }}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

interface VisitRowProps {
  visit: HistoryVisit;
  currency: string;
  isSelected: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onSelect: () => void;
}

function VisitRow({ visit, currency, isSelected, isOpen, onToggle, onSelect }: VisitRowProps) {
  const Icon = visit.kind === 'repair' ? HammerIcon : ClipboardListIcon;
  const detail = describeVisitDetail(visit);
  const children = visitChildren(visit, currency);

  return (
    <li
      className={cn(
        'bg-card flex flex-col rounded-lg border',
        isSelected && 'border-primary ring-ring/20 ring-2'
      )}
    >
      <div className="flex items-center gap-2 p-3">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={isOpen ? 'Cerrar el detalle' : 'Ver el detalle'}
          aria-expanded={isOpen}
          disabled={children.length === 0}
          onClick={onToggle}
        >
          <ChevronRightIcon className={cn('transition-transform', isOpen && 'rotate-90')} />
        </Button>
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={isSelected}
          className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-sm text-left focus-visible:outline-2 md:grid-cols-[auto_minmax(0,1fr)_7rem_6rem_7.5rem]"
        >
          <span
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-md',
              visit.kind === 'repair' ? 'bg-warning/15 text-warning' : 'bg-primary/10 text-primary'
            )}
            aria-hidden
          >
            <Icon className="size-4" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-sm font-medium">{describeVisitTitle(visit)}</span>
            {detail ? (
              <span className="text-muted-foreground truncate text-xs">{detail}</span>
            ) : null}
          </span>
          <span className="text-muted-foreground hidden text-xs md:block">
            {dateFormat.format(new Date(visit.at))}
          </span>
          <span className="hidden text-right text-sm font-semibold tabular-nums md:block">
            {visit.km === null ? '—' : `${numberFormat.format(visit.km)} km`}
          </span>
          <span className="flex shrink-0 flex-col items-end gap-1 text-xs">
            <span className="text-muted-foreground md:hidden">
              {dateFormat.format(new Date(visit.at))}
              {visit.km === null ? '' : ` · ${numberFormat.format(visit.km)} km`}
            </span>
            {visit.kind === 'repair' ? (
              <StatusBadge tone={repairStatusTones[visit.repair.status]}>
                <NomenclatorText group="RPR" code={visit.repair.status} />
              </StatusBadge>
            ) : (
              <StatusBadge tone={orderStatusTones[visit.order.status]}>
                <NomenclatorText group="ORD" code={visit.order.status} />
              </StatusBadge>
            )}
          </span>
        </button>
      </div>
      {isOpen ? (
        <ul className="flex flex-col gap-1 border-t px-4 py-3 text-sm sm:pl-14">
          {children.map((child) => (
            <li key={child.key} className="flex justify-between gap-4">
              <span className="min-w-0">
                {child.name}
                {child.meta ? <span className="text-muted-foreground"> · {child.meta}</span> : null}
              </span>
              <span className="text-muted-foreground shrink-0">{child.amount}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export interface VisitChild {
  key: string;
  name: string;
  meta: string | null;
  amount: string;
}

const itemKindLabels = { labor: 'Servicio', part: 'Repuesto' } as const;

/** What a visit holds: an order's items, or a repair's stages with their orders. */
export function visitChildren(visit: HistoryVisit, currency: string): VisitChild[] {
  if (visit.kind === 'order') {
    return visit.order.items.map((item) => ({
      key: item.id,
      name:
        item.quantity === 1
          ? item.description
          : `${item.description} ×${numberFormat.format(item.quantity)}`,
      meta: itemKindLabels[item.kind],
      amount: formatMoney(item.lineTotal, currency),
    }));
  }
  return visit.repair.stages.map((stage, index) => ({
    key: stage.id,
    name: `Etapa ${String(index + 1)} · ${stage.title}`,
    meta: stage.order
      ? `Orden #${String(stage.order.number)} · ${orderStatusLabels[stage.order.status]}`
      : stage.isSkipped
        ? 'Salteada'
        : stage.isExternal
          ? 'Afuera del taller'
          : 'Sin orden todavía',
    amount: stage.order
      ? formatMoney(stage.order.total, currency)
      : stage.estimatedAmount === null
        ? '—'
        : `${formatMoney(stage.estimatedAmount, currency)} est.`,
  }));
}
