import { Avatar, AvatarFallback, cn } from '@core/ui';

import { getInitials } from '../initials';

export interface InitialsAvatarProps {
  /** Whose initials: the customer, the person signed in. */
  name: string;
  /** `sm` fits a table row or a list; `default` a card header or the menu. */
  size?: 'sm' | 'default' | undefined;
  className?: string | undefined;
}

const sizeClasses: Record<NonNullable<InitialsAvatarProps['size']>, string> = {
  sm: 'size-8 text-xs',
  default: 'size-10 text-sm',
};

/**
 * A round avatar with the person's initials in the theme's primary tint, the same in every
 * screen: there are no profile photos, so the letters are the face.
 */
export function InitialsAvatar({ name, size = 'default', className }: InitialsAvatarProps) {
  return (
    <Avatar className={cn(sizeClasses[size], className)} aria-hidden="true">
      <AvatarFallback className="bg-primary/10 text-primary font-medium">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
