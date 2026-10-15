import { Badge, Button, cn, Kbd } from '@core/ui';
import { LogOutIcon, SearchIcon, WrenchIcon } from 'lucide-react';
import Link from 'next/link';

import type { NavigationItem } from '../shell.constants';

interface ShopHeaderProps {
  shopName: string;
  userName: string;
  items: NavigationItem[];
  activeHref: string;
  onSearchClick: () => void;
  onSignOut: () => void;
  isSigningOut: boolean;
}

export function ShopHeader({
  shopName,
  userName,
  items,
  activeHref,
  onSearchClick,
  onSignOut,
  isSigningOut,
}: ShopHeaderProps) {
  return (
    <header className="bg-background border-b">
      <div className="container mx-auto flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <div className="flex items-center gap-2 font-semibold">
          <WrenchIcon className="text-primary h-5 w-5" />
          <span>{shopName}</span>
        </div>
        <nav className="flex flex-1 items-center gap-1" aria-label="Secciones">
          {items.map(({ href, label, icon: Icon, badge }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === activeHref ? 'page' : undefined}
              className={cn(
                'text-muted-foreground hover:text-foreground flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm',
                href === activeHref && 'bg-muted text-foreground font-medium'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
              {badge ? (
                <Badge
                  className="h-5 min-w-5 px-1.5 tabular-nums"
                  aria-label={`${String(badge)} por responder`}
                >
                  {badge}
                </Badge>
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 text-sm">
          <Button variant="outline" size="sm" onClick={onSearchClick}>
            <SearchIcon />
            Buscar
            <Kbd className="hidden xl:inline-flex">Ctrl K</Kbd>
          </Button>
          <span className="text-muted-foreground hidden xl:inline">{userName}</span>
          <Button variant="ghost" size="sm" onClick={onSignOut} disabled={isSigningOut}>
            <LogOutIcon />
            Salir
          </Button>
        </div>
      </div>
    </header>
  );
}
