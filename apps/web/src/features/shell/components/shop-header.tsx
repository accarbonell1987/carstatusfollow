import { Button, cn, Kbd } from '@core/ui';
import { CircleHelpIcon, SearchIcon, WrenchIcon } from 'lucide-react';
import Link from 'next/link';

import type { NavigationGroup } from '../shell.types';

import { DesktopNavigation } from './desktop-navigation';
import { MobileNavigation } from './mobile-navigation';
import { UserMenu } from './user-menu';

interface ShopHeaderProps {
  shopName: string;
  userName: string;
  userEmail: string;
  roleLabel: string;
  /** The signed-in person's own account screen. */
  accountHref: string;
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
  userEmail,
  roleLabel,
  accountHref,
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
          <UserMenu
            userName={userName}
            userEmail={userEmail}
            roleLabel={roleLabel}
            shopName={shopName}
            accountHref={accountHref}
            onSignOut={onSignOut}
            isSigningOut={isSigningOut}
          />
        </div>
      </div>
    </header>
  );
}
