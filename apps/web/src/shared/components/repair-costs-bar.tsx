import { cn } from '@core/ui';

/**
 * Shades of the theme's primary colour, strongest first, so the bar follows the shop's
 * colour theme and dark mode instead of a fixed palette.
 */
const segmentShades = ['bg-primary', 'bg-primary/70', 'bg-primary/45', 'bg-muted-foreground/50'];

export function costShadeOf(index: number): string {
  return segmentShades[index % segmentShades.length] ?? 'bg-primary';
}

interface RepairCostsBarProps {
  /** What each part cost, in display order; zero-amount parts are left out of the bar. */
  amounts: number[];
  className?: string | undefined;
}

/** One bar split by stage, the way a budget breakdown reads at a glance. */
export function RepairCostsBar({ amounts, className }: RepairCostsBarProps) {
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  return (
    <div
      className={cn('bg-muted flex h-2 w-full gap-0.5 overflow-hidden rounded-full', className)}
      aria-hidden
    >
      {total > 0
        ? amounts.map((amount, index) =>
            amount > 0 ? (
              <span
                key={index}
                className={cn('h-full', costShadeOf(index))}
                style={{ width: `${String((amount / total) * 100)}%` }}
              />
            ) : null
          )
        : null}
    </div>
  );
}
