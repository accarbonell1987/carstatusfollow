import { cn } from '@core/ui';
import { Building2Icon } from 'lucide-react';

import type { CustomerKind } from '../customers.types';

import { InitialsAvatar } from '@/shared/components';

interface CustomerAvatarProps {
  name: string;
  kind: CustomerKind;
  size?: 'sm' | 'default' | undefined;
}

/** People get their initials in a circle; companies a building in a square, at a glance. */
export function CustomerAvatar({ name, kind, size = 'default' }: CustomerAvatarProps) {
  if (kind === 'person') {
    return <InitialsAvatar name={name} size={size} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'bg-primary/10 text-primary flex shrink-0 items-center justify-center rounded-md',
        size === 'sm' ? 'size-8' : 'size-10'
      )}
    >
      <Building2Icon className="size-1/2" />
    </span>
  );
}
