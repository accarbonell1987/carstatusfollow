import { cn, Progress } from '@core/ui';

import type { RepairJob } from '@/types/entities';

interface RepairProgressProps {
  progress: RepairJob['progress'];
  /** Bigger numbers for the detail header; the cards use the compact size. */
  size?: 'compact' | 'large' | undefined;
  /** On a card filled with the theme colour, the bar flips to its foreground to stay visible. */
  isInverted?: boolean | undefined;
  className?: string | undefined;
}

/** "Avance 40%" over a bar, with how many stages that is. */
export function RepairProgress({
  progress,
  size = 'compact',
  isInverted = false,
  className,
}: RepairProgressProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold tracking-widest uppercase opacity-70">Avance</span>
        <span
          className={cn(
            'font-bold tabular-nums',
            size === 'large' ? 'text-primary text-2xl' : 'text-xl'
          )}
        >
          {progress.percent}%
        </span>
      </div>
      <Progress
        value={progress.percent}
        aria-label={`Avance de la reparación: ${String(progress.percent)}%`}
        className={cn(
          size === 'large' ? 'h-2.5' : 'h-1.5',
          isInverted && 'bg-primary-foreground/25 [&>*]:bg-primary-foreground'
        )}
      />
      <span className="text-xs opacity-70">
        {progress.done} de {progress.total} {progress.total === 1 ? 'etapa' : 'etapas'}
      </span>
    </div>
  );
}
