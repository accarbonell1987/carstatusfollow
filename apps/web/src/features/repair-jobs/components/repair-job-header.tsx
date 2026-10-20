import {
  Alert,
  AlertDescription,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@core/ui';
import { LinkIcon, MoreHorizontalIcon, PauseIcon, PencilIcon, PlayIcon } from 'lucide-react';

import type { RepairJob } from '../repair-jobs.types';

import {
  daysInShop,
  describeRepairVehicle,
  formatCalendarDate,
  repairStatusLabels,
  repairStatusTones,
} from '@/shared';
import { RepairProgress, StatusBadge, VehicleThumbnail, WhatsAppButton } from '@/shared/components';

const startFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

interface RepairJobHeaderProps {
  job: RepairJob;
  /** The vehicle's cover link, when it has one. */
  coverUrl?: string | undefined;
  now: Date;
  /** What to tell the customer about the repair; the button opens WhatsApp with it. */
  customerMessage: string;
  isSaving: boolean;
  /** Without these the person only reads: mechanics follow repairs, they do not plan them. */
  onEdit?: (() => void) | undefined;
  onPause?: (() => void) | undefined;
  onResume?: (() => void) | undefined;
  onCancel?: (() => void) | undefined;
  onReopen?: (() => void) | undefined;
  onDelete?: (() => void) | undefined;
  onSharePortal?: (() => void) | undefined;
  onSaveAsTemplate?: (() => void) | undefined;
}

/** The top of a repair: what it is, for whom, how far along, and what can be done with it. */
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
}: RepairJobHeaderProps) {
  const isOpen = job.status === 'active' || job.status === 'on_hold';
  const days = daysInShop(job.startedAt, job.finishedAt ? new Date(job.finishedAt) : now);
  const menuItems = [
    onSaveAsTemplate
      ? { label: 'Guardar como plantilla', onSelect: onSaveAsTemplate, isDestructive: false }
      : null,
    isOpen && onCancel
      ? { label: 'Cancelar reparación', onSelect: onCancel, isDestructive: true }
      : null,
    job.status === 'cancelled' && onReopen
      ? { label: 'Reabrir', onSelect: onReopen, isDestructive: false }
      : null,
    onDelete ? { label: 'Borrar reparación', onSelect: onDelete, isDestructive: true } : null,
  ].filter((item) => item !== null);

  return (
    <section className="bg-card overflow-hidden rounded-xl border">
      <div className="from-muted/60 to-card flex flex-col gap-5 bg-gradient-to-b p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">
            Reparación {String(job.number).padStart(2, '0')} · desde{' '}
            {startFormat.format(new Date(job.startedAt))} · {days} {days === 1 ? 'día' : 'días'}
          </p>
          <StatusBadge tone={repairStatusTones[job.status]}>
            {repairStatusLabels[job.status]}
          </StatusBadge>
        </div>
        <div className="flex items-start gap-4">
          <VehicleThumbnail url={coverUrl} size="lg" className="hidden sm:flex" />
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl leading-none font-bold tracking-tight uppercase sm:text-3xl">
              {describeRepairVehicle(job.vehicle)}
            </h1>
            <p className="text-lg font-medium">{job.title}</p>
            <p className="text-muted-foreground text-sm">
              {job.customer.name}
              {job.customer.phone ? ` · ${job.customer.phone}` : ''}
              {job.estimatedEndDate
                ? ` · Entrega estimada: ${formatCalendarDate(job.estimatedEndDate)}`
                : ''}
            </p>
            {job.summary ? <p className="mt-2 max-w-3xl text-sm">{job.summary}</p> : null}
          </div>
        </div>
        {job.status === 'on_hold' && job.holdReason ? (
          <Alert className="border-warning/50 bg-warning/10">
            <PauseIcon />
            <AlertDescription>
              <span>
                <strong>Pausada:</strong> {job.holdReason}
              </span>
            </AlertDescription>
          </Alert>
        ) : null}
        <RepairProgress progress={job.progress} size="large" />
        <div className="flex flex-wrap items-center gap-2">
          {menuItems.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Más acciones"
                  disabled={isSaving}
                >
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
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
          {onSharePortal ? (
            <Button variant="outline" size="sm" onClick={onSharePortal}>
              <LinkIcon />
              Link del portal
            </Button>
          ) : null}
          <WhatsAppButton phone={job.customer.phone} message={customerMessage} />
          {onEdit && job.status !== 'cancelled' ? (
            <Button variant="outline" size="sm" onClick={onEdit} disabled={isSaving}>
              <PencilIcon />
              Editar
            </Button>
          ) : null}
          {job.status === 'active' && onPause ? (
            <Button variant="outline" size="sm" onClick={onPause} disabled={isSaving}>
              <PauseIcon />
              Pausar
            </Button>
          ) : null}
          {job.status === 'on_hold' && onResume ? (
            <Button size="sm" onClick={onResume} disabled={isSaving}>
              <PlayIcon />
              Reanudar
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
