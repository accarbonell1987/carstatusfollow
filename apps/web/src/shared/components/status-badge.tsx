import { Badge, type BadgeProps } from '@core/ui';
import type { ReactNode } from 'react';

import type { StatusTone } from '../status-tones';

/**
 * shadcn's Badge as it comes: its own variants where one means the same (primary, destructive,
 * secondary), and the same solid fill in the success and warning tokens for the two it lacks.
 */
const toneProps: Record<StatusTone, { variant: BadgeProps['variant']; className?: string }> = {
  info: { variant: 'default' },
  danger: { variant: 'destructive' },
  neutral: { variant: 'secondary' },
  muted: { variant: 'secondary', className: 'text-muted-foreground' },
  success: {
    variant: 'default',
    className: 'bg-success text-success-foreground hover:bg-success/80',
  },
  warning: {
    variant: 'default',
    className: 'bg-warning text-warning-foreground hover:bg-warning/80',
  },
};

interface StatusBadgeProps {
  tone: StatusTone;
  children: ReactNode;
}

/** A state, the same way in every list and card of the shop and the portal. */
export function StatusBadge({ tone, children }: StatusBadgeProps) {
  const { variant, className } = toneProps[tone];
  return (
    <Badge variant={variant} className={className}>
      {children}
    </Badge>
  );
}
