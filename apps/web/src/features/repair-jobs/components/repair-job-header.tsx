import {
  Alert,
  AlertDescription,
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@core/ui';
import {
  CheckIcon,
  ClipboardPlusIcon,
  LinkIcon,
  MinusIcon,
  MoreHorizontalIcon,
  PauseIcon,
  PlayIcon,
  XIcon,
} from 'lucide-react';

import { currentStageOf, stageBarStateOf, type StageBarState } from '../repair-job-list';
import type { RepairJob, RepairStage } from '../repair-jobs.types';

import { daysInShop, formatCalendarDate, repairStatusTones } from '@/shared';
import {
  NomenclatorText,
  PlateTag,
  StatusBadge,
  VehicleThumbnail,
  WhatsAppButton,
} from '@/shared/components';

const dayFormat = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });

interface RepairJobHeaderProps {
  job: RepairJob;
  /** The vehicle's cover link, when it has one. */
  coverUrl?: string | undefined;
  now: Date;
  /** What to tell the customer about the repair; the button opens WhatsApp with it. */
  customerMessage: string;
  isSaving: boolean;
  /** Without these the person only reads. */
  onEdit?: (() => void) | undefined;
  onPause?: (() => void) | undefined;
  onResume?: (() => void) | undefined;
  onCancel?: (() => void) | undefined;
  onReopen?: (() => void) | undefined;
  onDelete?: (() => void) | undefined;
  onSharePortal?: (() => void) | undefined;
  onSaveAsTemplate?: (() => void) | undefined;
  /** Opens the order of the stage the shop is on, when it has none yet. */
  onOpenStageOrder?: ((stage: RepairStage) => void) | undefined;
}

/**
 * The top of a repair, laid out like an order: what it is and for whom, a bar with a segment
 * per stage, and on the right the next step with the rest of the actions.
 */
export function RepairJobHeader({
  job,
  coverUrl,
  now,
  customerMessage,
  isSaving,
  onEdit,
  onPause,
  onResume,
  onCancel,
  onReopen,
  onDelete,
  onSharePortal,
  onSaveAsTemplate,
  onOpenStageOrder,
}: RepairJobHeaderProps) {
  const isOpen = job.status === 'active' || job.status === 'on_hold';
  const days = daysInShop(job.startedAt, job.finishedAt ? new Date(job.finishedAt) : now);
  const current = job.status === 'cancelled' ? null : currentStageOf(job);
  const menuItems = [
    onEdit && job.status !== 'cancelled'
      ? { label: 'Editar datos', onSelect: onEdit, isDestructive: false }
      : null,
    onSaveAsTemplate
      ? { label: 'Guardar como plantilla', onSelect: onSaveAsTemplate, isDestructive: false }
      : null,
    job.status === 'cancelled' && onReopen
      ? { label: 'Reabrir', onSelect: onReopen, isDestructive: false }
      : null,
    onDelete ? { label: 'Borrar reparación', onSelect: onDelete, isDestructive: true } : null,
  ].filter((item) => item !== null);
  const subtitle = [
    job.customer.name,
    `desde el ${dayFormat.format(new Date(job.startedAt))} (${String(days)} ${days === 1 ? 'día' : 'días'})`,
    job.estimatedEndDate ? `estimada ${formatCalendarDate(job.estimatedEndDate)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section className="bg-card flex flex-col gap-5 rounded-xl border p-5 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex min-w-0 flex-1 gap-4">
        <VehicleThumbnail url={coverUrl} size="lg" className="hidden sm:flex" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl leading-tight font-bold tracking-tight">
            Reparación #{String(job.number).padStart(2, '0')} · {job.title}
            <StatusBadge tone={repairStatusTones[job.status]}>
              <NomenclatorText group="RPR" code={job.status} />
            </StatusBadge>
          </h1>
          <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            {job.vehicle.make} {job.vehicle.model}
            {job.vehicle.plate ? <PlateTag plate={job.vehicle.plate} /> : null}· {subtitle}
          </p>
          {job.summary ? <p className="max-w-3xl text-sm">{job.summary}</p> : null}
          {job.status === 'on_hold' && job.holdReason ? (
            <Alert className="border-warning/50 bg-warning/10 max-w-2xl">
              <PauseIcon />
              <AlertDescription>
                <span>
                  <strong>Pausada:</strong> {job.holdReason}
                </span>
              </AlertDescription>
            </Alert>
          ) : null}
          {job.stages.length > 0 ? (
            <RepairStageBar
              stages={job.stages}
              currentStageId={current?.id ?? null}
              className="mt-2 max-w-2xl"
            />
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:items-end">
        <div className="flex flex-wrap items-center gap-2">
          {menuItems.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Más acciones" disabled={isSaving}>
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {menuItems.map((item) => (
                  <DropdownMenuItem
                    key={item.label}
                    className={item.isDestructive ? 'text-destructive' : undefined}
                    onSelect={item.onSelect}
                  >
                    {item.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          {job.status === 'active' && onPause ? (
            <Button variant="outline" onClick={onPause} disabled={isSaving}>
              <PauseIcon />
              Pausar
            </Button>
          ) : null}
          {job.status === 'on_hold' && onResume ? (
            <Button variant="outline" onClick={onResume} disabled={isSaving}>
              <PlayIcon />
              Reanudar
            </Button>
          ) : null}
          {current?.order === null && onOpenStageOrder ? (
            <Button
              onClick={() => {
                onOpenStageOrder(current);
              }}
              disabled={isSaving}
            >
              <ClipboardPlusIcon />
              Abrir orden de {current.title}
            </Button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-1 lg:justify-end">
          <WhatsAppButton phone={job.customer.phone} message={customerMessage} variant="ghost" />
          {onSharePortal ? (
            <Button variant="ghost" size="sm" onClick={onSharePortal}>
              <LinkIcon />
              Link del portal
            </Button>
          ) : null}
          {isOpen && onCancel ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={onCancel}
              disabled={isSaving}
            >
              <XIcon />
              Cancelar reparación
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

const barClasses: Record<StageBarState, string> = {
  done: 'bg-success',
  current: 'bg-primary',
  skipped: 'bg-muted-foreground/15',
  upcoming: 'bg-muted',
};

function describeStageMeta(stage: RepairStage): string {
  if (stage.isSkipped) {
    return 'Salteada';
  }
  if (stage.order) {
    const day = dayFormat.format(new Date(stage.order.finishedAt ?? stage.order.openedAt));
    return `Orden #${String(stage.order.number).padStart(4, '0')} · ${day}`;
  }
  return stage.isExternal ? 'Afuera del taller' : 'Sin orden';
}

/** A segment per stage, coloured as far as the repair got, with its name and order under it. */
function RepairStageBar({
  stages,
  currentStageId,
  className,
}: {
  stages: RepairStage[];
  currentStageId: string | null;
  className?: string | undefined;
}) {
  return (
    <ol
      className={cn('grid gap-1.5', className)}
      style={{ gridTemplateColumns: `repeat(${String(stages.length)}, minmax(0, 1fr))` }}
      aria-label="Avance por etapa"
    >
      {stages.map((stage) => {
        const state = stageBarStateOf(stage, currentStageId);
        return (
          <li
            key={stage.id}
            className="flex min-w-0 flex-col gap-1.5"
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className={cn('h-1.5 rounded-full', barClasses[state])} aria-hidden />
            <span className="flex min-w-0 flex-col">
              <span
                className={cn(
                  'flex items-center gap-1 truncate text-xs',
                  state === 'current' && 'text-primary font-semibold',
                  state === 'done' && 'text-foreground font-medium',
                  (state === 'skipped' || state === 'upcoming') && 'text-muted-foreground'
                )}
              >
                {state === 'done' ? <CheckIcon className="size-3 shrink-0" /> : null}
                {state === 'skipped' ? <MinusIcon className="size-3 shrink-0" /> : null}
                <span className="truncate">{stage.title}</span>
              </span>
              <span className="text-muted-foreground hidden truncate text-[11px] sm:block">
                {describeStageMeta(stage)}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
