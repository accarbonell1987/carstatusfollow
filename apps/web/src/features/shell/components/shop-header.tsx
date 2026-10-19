import { Button, cn, Kbd } from '@core/ui';
import { CircleHelpIcon, SearchIcon } from 'lucide-react';
import Link from 'next/link';

import type { NavigationGroup } from '../shell.types';

import { DesktopNavigation } from './desktop-navigation';
import { MobileNavigation } from './mobile-navigation';
import { UserMenu } from './user-menu';

import { ShopBrand } from '@/shared/components';

interface ShopHeaderProps {
  shopName: string;
  /** Shown next to the name once the owner uploads one. */
  shopLogoUrl: string | null;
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
  shopLogoUrl,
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
    // Sticky so the menu and the search stay at hand while scrolling a long order. On a
    // phone it is a single row: menu, shop, search icon and avatar; help moves into the menu.
    <header className="bg-background sticky top-0 z-40 border-b">
      <div className="container mx-auto flex items-center gap-2 px-4 py-3 lg:gap-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 lg:flex-none">
          <MobileNavigation
            shopName={shopName}
            shopLogoUrl={shopLogoUrl}
            userName={userName}
            roleLabel={roleLabel}
            groups={groups}
            activeHref={activeHref}
            helpHref={helpHref}
            isHelpActive={isHelpActive}
            accountHref={accountHref}
            onSignOut={onSignOut}
            isSigningOut={isSigningOut}
          />
          <ShopBrand name={shopName} logoUrl={shopLogoUrl} />
        </div>
        <DesktopNavigation groups={groups} activeHref={activeHref} />
        <div className="flex shrink-0 items-center gap-2 text-sm">
          <Button
            variant="outline"
            size="icon-sm"
            className="sm:hidden"
            aria-label="Buscar"
            onClick={onSearchClick}
          >
            <SearchIcon />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="hidden sm:inline-flex"
            onClick={onSearchClick}
          >
            <SearchIcon />
            Buscar
            <Kbd className="hidden xl:inline-flex">Ctrl K</Kbd>
          </Button>
          <Link
            href={helpHref}
            aria-current={isHelpActive ? 'page' : undefined}
            className={cn(
              'text-muted-foreground hover:text-foreground hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 lg:flex',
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
