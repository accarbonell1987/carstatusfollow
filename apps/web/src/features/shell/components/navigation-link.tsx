/**
 * One navigation entry as a plain link: the top bar uses it for groups with a single
 * section, the mobile menu for every section.
 */
import { Badge, cn } from '@core/ui';
import Link from 'next/link';

import type { NavigationItem } from '../shell.types';

interface NavigationBadgeProps {
  count: number;
}

/** The pending count next to a section or group; nothing when there is nothing pending. */
export function NavigationBadge({ count }: NavigationBadgeProps) {
  if (count === 0) {
    return null;
  }
  return (
    <Badge
      className="h-5 min-w-5 px-1.5 tabular-nums"
      aria-label={`${String(count)} por responder`}
    >
      {count}
    </Badge>
  );
}

export const navigationEntryClassName =
  'text-muted-foreground hover:text-foreground flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm';

export const activeNavigationEntryClassName = 'bg-muted text-foreground font-medium';

interface NavigationLinkProps {
  item: NavigationItem;
  isActive: boolean;
  /** Lets a container such as the mobile menu close itself once a section is picked. */
  onNavigate?: (() => void) | undefined;
}

export function NavigationLink({ item, isActive, onNavigate }: NavigationLinkProps) {
  const { href, label, icon: Icon, badge } = item;
  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      onClick={() => {
        onNavigate?.();
      }}
      className={cn(navigationEntryClassName, isActive && activeNavigationEntryClassName)}
    >
      <Icon className="h-4 w-4" />
      {label}
      <NavigationBadge count={badge ?? 0} />
    </Link>
  );
}
