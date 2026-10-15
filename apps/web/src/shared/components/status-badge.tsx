import { Badge, cn } from '@core/ui';
import type { ReactNode } from 'react';

import type { StatusTone } from '../status-tones';

/**
 * Solid fills from the design tokens, one per meaning, so no two states of the same thing
 * look alike. Text always sits on its token's foreground for contrast.
 */
const toneClasses: Record<StatusTone, string> = {
  neutral: 'bg-background text-foreground border-border',
  info: 'bg-primary text-primary-foreground border-transparent',
  warning: 'bg-warning text-warning-foreground border-transparent',
  success: 'bg-success text-success-foreground border-transparent',
  danger: 'bg-destructive text-destructive-foreground border-transparent',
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
