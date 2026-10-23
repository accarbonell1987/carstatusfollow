import { cn } from '@core/ui';

export interface PlateTagProps {
  plate: string;
  /** `sm` next to a name in a list; `md` in a card or a page title. */
  size?: 'sm' | 'md' | undefined;
  className?: string | undefined;
}

const sizeClasses = {
  sm: 'px-1.5 text-[11px]',
  md: 'px-2 py-0.5 text-sm',
} as const;

/** A license plate drawn like one: monospaced, bold, with a dark border. */
export function PlateTag({ plate, size = 'sm', className }: PlateTagProps) {
  return (
    <span
      className={cn(
        'border-foreground bg-background shrink-0 rounded border-[1.5px] font-mono font-bold tracking-wider whitespace-nowrap',
        sizeClasses[size],
        className
      )}
    >
      {plate}
    </span>
  );
}
