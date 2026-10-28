'use client';

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@core/ui';
import { CalendarClockIcon, MoreHorizontalIcon, PlusIcon } from 'lucide-react';
import { Fragment } from 'react';

import { describePlanNext, describeRuleSource, type PlanDialogMode } from '../maintenance-plan';

import { describeInterval, dueStatusTones } from '@/shared';
import { NomenclatorText, StatusBadge } from '@/shared/components';
import type { VehiclePlan, VehiclePlanItem } from '@/types/entities';

interface MaintenancePlanCardProps {
  plan: VehiclePlan | null;
  isLoading: boolean;
  loadError: string | null;
  /** "km", "mi" or "h", as the vehicle counts. */
  distanceUnit: string;
  /** Without it the person only reads. */
  canEdit: boolean;
  isBusy: boolean;
  onAdd: () => void;
  onOpenRow: (item: VehiclePlanItem, mode: Exclude<PlanDialogMode, 'add'>) => void;
  onExclude: (item: VehiclePlanItem) => void;
  onRestore: (serviceTypeId: string) => void;
}

/** The services this vehicle follows, where each plan comes from and when it is due next. */
export function MaintenancePlanCard({
  plan,
  isLoading,
  loadError,
  distanceUnit,
  canEdit,
  isBusy,
  onAdd,
  onOpenRow,
  onExclude,
  onRestore,
}: MaintenancePlanCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <CardTitle className="flex items-center gap-2">
            <CalendarClockIcon className="text-primary h-5 w-5" />
            Plan de mantenimiento
          </CardTitle>
          <CardDescription>
            Los services que sigue este vehículo y cuándo le toca cada uno.
          </CardDescription>
        </div>
        {canEdit ? (
          <Button variant="outline" size="sm" onClick={onAdd} disabled={plan === null}>
            <PlusIcon />
            Agregar service
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {isLoading ? (
          <p className="text-muted-foreground text-sm">Cargando…</p>
        ) : loadError ? (
          <p className="text-destructive text-sm">{loadError}</p>
        ) : plan === null || plan.items.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Sin services en el plan. Agregá los que tiene que seguir este vehículo, o cargá un plan
            del taller en Configuración → Planes de mantenimiento.
          </p>
        ) : (
          plan.items.map((item) => (
            <PlanRow
              key={item.serviceType.id}
              item={item}
              distanceUnit={distanceUnit}
              canEdit={canEdit}
              onOpenRow={onOpenRow}
              onExclude={onExclude}
            />
          ))
        )}
        {plan && plan.excluded.length > 0 ? (
          <p className="text-muted-foreground text-xs">
            Quitado de este vehículo:{' '}
            {plan.excluded.map((excluded, index) => (
              <Fragment key={excluded.serviceType.id}>
                {index > 0 ? ', ' : null}
                {excluded.serviceType.name}
                {canEdit ? (
                  <>
                    {' '}
                    <button
                      type="button"
                      className="text-primary hover:underline disabled:opacity-50"
                      disabled={isBusy}
                      onClick={() => {
                        onRestore(excluded.serviceType.id);
                      }}
                    >
                      Volver a agregar
                    </button>
                  </>
                ) : null}
              </Fragment>
            ))}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

interface PlanRowProps {
  item: VehiclePlanItem;
  distanceUnit: string;
  canEdit: boolean;
  onOpenRow: MaintenancePlanCardProps['onOpenRow'];
  onExclude: MaintenancePlanCardProps['onExclude'];
}

function PlanRow({ item, distanceUnit, canEdit, onOpenRow, onExclude }: PlanRowProps) {
  const { rule, due, serviceType } = item;
  const detail = rule
    ? `${describeInterval(rule, distanceUnit)} · ${describeRuleSource(rule)}`
    : 'Sin plan: ya no se agenda';

  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">{serviceType.name}</span>
        <span className="text-muted-foreground text-xs">{detail}</span>
      </div>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        {due ? (
          <span className="text-sm">{describePlanNext(due, distanceUnit)}</span>
        ) : canEdit ? (
          <Button
            variant="link"
            size="sm"
            className="px-0"
            onClick={() => {
              onOpenRow(item, 'lastDone');
            }}
          >
            Cargar la última vez
          </Button>
        ) : (
          <span className="text-muted-foreground text-sm">Sin la última vez</span>
        )}
        <span className="flex shrink-0 items-center gap-1 whitespace-nowrap">
          {due ? (
            <StatusBadge tone={dueStatusTones[due.status]}>
              <NomenclatorText group="VEN" code={due.status} />
            </StatusBadge>
          ) : (
            <StatusBadge tone="muted">SIN DATOS</StatusBadge>
          )}
          {canEdit && rule ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Acciones para ${serviceType.name}`}
                >
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={() => {
                    onOpenRow(item, 'interval');
                  }}
                >
                  Cambiar intervalo
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    onOpenRow(item, 'lastDone');
                  }}
                >
                  Cargar la última vez
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive"
                  onSelect={() => {
                    onExclude(item);
                  }}
                >
                  Quitar de este vehículo
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </span>
      </div>
    </div>
  );
}
