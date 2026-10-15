import { Button, cn, Kbd } from '@core/ui';
import { CircleHelpIcon, CircleUserIcon, LogOutIcon, SearchIcon, WrenchIcon } from 'lucide-react';
import Link from 'next/link';

import type { NavigationGroup } from '../shell.types';

import { DesktopNavigation } from './desktop-navigation';
import { MobileNavigation } from './mobile-navigation';

interface ShopHeaderProps {
  shopName: string;
  userName: string;
  /** The signed-in person's own account screen. */
  accountHref: string;
  isAccountActive: boolean;
  groups: NavigationGroup[];
  /** The help center: how to use the system, step by step. */
  helpHref: string;
  isHelpActive: boolean;
  /** null when the screen is not one of the sections. */
  activeHref: string | null;
  onSearchClick: () => void;
  onSignOut: () => void;
  isSigningOut: boolean;
}

export function ShopHeader({
  shopName,
  userName,
  accountHref,
  isAccountActive,
  groups,
  helpHref,
  isHelpActive,
  activeHref,
  onSearchClick,
  onSignOut,
  isSigningOut,
}: ShopHeaderProps) {
  return (
    <header className="bg-background border-b">
      <div className="container mx-auto flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <div className="flex flex-1 items-center gap-2 font-semibold lg:flex-none">
          <MobileNavigation shopName={shopName} groups={groups} activeHref={activeHref} />
          <WrenchIcon className="text-primary h-5 w-5" />
          <span>{shopName}</span>
        </div>
        <DesktopNavigation groups={groups} activeHref={activeHref} />
        <div className="flex items-center gap-2 text-sm">
          <Button variant="outline" size="sm" onClick={onSearchClick}>
            <SearchIcon />
            Buscar
            <Kbd className="hidden xl:inline-flex">Ctrl K</Kbd>
          </Button>
          <Link
            href={helpHref}
            aria-current={isHelpActive ? 'page' : undefined}
            className={cn(
              'text-muted-foreground hover:text-foreground flex items-center gap-1.5 rounded-md px-2.5 py-1.5',
              isHelpActive && 'bg-muted text-foreground font-medium'
            )}
          >
            <CircleHelpIcon className="h-4 w-4" />
            Ayuda
          </Link>
          <Link
            href={accountHref}
            aria-current={isAccountActive ? 'page' : undefined}
            aria-label={`Mi cuenta (${userName})`}
            className={cn(
              'text-muted-foreground hover:text-foreground flex items-center gap-1.5 rounded-md px-2.5 py-1.5',
              isAccountActive && 'bg-muted text-foreground font-medium'
            )}
          >
            <CircleUserIcon className="h-4 w-4" />
            <span className="hidden xl:inline">{userName}</span>
          </Link>
          <Button variant="ghost" size="sm" onClick={onSignOut} disabled={isSigningOut}>
            <LogOutIcon />
            Salir
          </Button>
        </div>
      </div>
    </header>
  );
}
