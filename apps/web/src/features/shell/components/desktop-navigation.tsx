/**
 * The top-bar navigation on wide screens: one dropdown per group, or a plain link when
 * the group has a single visible section (a menu with one option is just an extra click).
 */
import {
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@core/ui';
import { ChevronDownIcon } from 'lucide-react';
import Link from 'next/link';

import { getGroupBadge, isGroupActive, type NavigationGroup } from '../shell.types';

import {
  activeNavigationEntryClassName,
  NavigationBadge,
  NavigationLink,
  navigationEntryClassName,
} from './navigation-link';

interface DesktopNavigationProps {
  groups: NavigationGroup[];
  activeHref: string | null;
}

export function DesktopNavigation({ groups, activeHref }: DesktopNavigationProps) {
  return (
    <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Secciones">
      {groups.map((group) => {
        const [onlyItem] = group.items;
        if (group.items.length === 1 && onlyItem) {
          return (
            <NavigationLink
              key={group.id}
              item={onlyItem}
              isActive={onlyItem.href === activeHref}
            />
          );
        }
        return <NavigationGroupMenu key={group.id} group={group} activeHref={activeHref} />;
      })}
    </nav>
  );
}

interface NavigationGroupMenuProps {
  group: NavigationGroup;
  activeHref: string | null;
}

function NavigationGroupMenu({ group, activeHref }: NavigationGroupMenuProps) {
  const isActive = isGroupActive(group, activeHref);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(navigationEntryClassName, isActive && activeNavigationEntryClassName)}
      >
        {group.label}
        <NavigationBadge count={getGroupBadge(group)} />
        <ChevronDownIcon className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {group.items.map(({ href, label, icon: Icon, badge }) => (
          <DropdownMenuItem key={href} asChild>
            <Link
              href={href}
              aria-current={href === activeHref ? 'page' : undefined}
              className={cn(href === activeHref && 'font-medium')}
            >
              <Icon />
              {label}
              <NavigationBadge count={badge ?? 0} />
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
