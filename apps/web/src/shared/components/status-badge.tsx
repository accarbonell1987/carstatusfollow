import { Badge, cn } from '@core/ui';
import type { ReactNode } from 'react';

import type { StatusTone } from '../status-tones';

/**
 * Soft tints of the design tokens, one per meaning: the badge names the state without
 * shouting, and only the tone's own colour carries the difference. Text uses the token itself.
 */
const toneClasses: Record<StatusTone, string> = {
  neutral: 'bg-muted text-foreground border-transparent',
  info: 'bg-primary/10 text-primary border-transparent',
  warning: 'bg-warning/15 text-warning border-transparent',
  success: 'bg-success/15 text-success border-transparent',
  danger: 'bg-destructive/10 text-destructive border-transparent',
  muted: 'bg-muted text-muted-foreground border-transparent',
};

interface StatusBadgeProps {
  tone: StatusTone;
  children: ReactNode;
}

export function StatusBadge({ tone, children }: StatusBadgeProps) {
  return (
    <Badge variant="outline" className={cn('shadow-none', toneClasses[tone])}>
      {children}
    </Badge>
  );
}
