/**
 * The navigation on narrow screens: a menu button that opens a side panel with who is
 * signed in, each group as a labeled section, and help, the account and signing out at the
 * end, since the top bar has no room for them on a phone. The panel closes as soon as
 * something is picked.
 */
import {
  Button,
  cn,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@core/ui';
import { CircleHelpIcon, MenuIcon, MessageSquareIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { getGroupBadge, type NavigationGroup } from '../shell.types';

import {
  activeNavigationEntryClassName,
  NavigationBadge,
  NavigationLink,
  navigationEntryClassName,
} from './navigation-link';

import { InitialsAvatar, ShopBrand } from '@/shared/components';

interface MobileNavigationProps {
  shopName: string;
  shopLogoUrl: string | null;
  userName: string;
  roleLabel: string;
  groups: NavigationGroup[];
  activeHref: string | null;
  helpHref: string;
  isHelpActive: boolean;
  onFeedbackClick: () => void;
}

export function MobileNavigation({
  shopName,
  shopLogoUrl,
  userName,
  roleLabel,
  groups,
  activeHref,
  helpHref,
  isHelpActive,
  onFeedbackClick,
}: MobileNavigationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pendingCount = groups.reduce((total, group) => total + getGroupBadge(group), 0);

  const handleNavigate = () => {
    setIsOpen(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="lg:hidden" aria-label="Abrir menú">
          <MenuIcon />
          <NavigationBadge count={pendingCount} />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex flex-col overflow-y-auto">
        <SheetHeader className="text-left">
          <SheetTitle>
            <ShopBrand name={shopName} logoUrl={shopLogoUrl} />
          </SheetTitle>
          <SheetDescription className="flex items-center gap-2">
            <InitialsAvatar name={userName} size="sm" />
            <span>
              {userName} · {roleLabel}
            </span>
          </SheetDescription>
        </SheetHeader>
        <nav className="flex flex-col gap-4" aria-label="Secciones">
          {groups.map((group) => (
            <section key={group.id} className="flex flex-col gap-1">
              {/* A lone section needs no heading repeating its own name. */}
              {group.items.length > 1 ? (
                <h2 className="text-muted-foreground px-2.5 text-xs font-medium tracking-wide uppercase">
                  {group.label}
                </h2>
              ) : null}
              {group.items.map((item) => (
                <NavigationLink
                  key={item.href}
                  item={item}
                  isActive={item.href === activeHref}
                  onNavigate={handleNavigate}
                />
              ))}
            </section>
          ))}
        </nav>
        {/* Pushed to the bottom of the panel, away from the sections. */}
        <div className="mt-auto flex flex-col gap-1">
          <Separator className="mb-2" />
          <Link
            href={helpHref}
            aria-current={isHelpActive ? 'page' : undefined}
            onClick={handleNavigate}
            className={cn(navigationEntryClassName, isHelpActive && activeNavigationEntryClassName)}
          >
            <CircleHelpIcon className="h-4 w-4" />
            Ayuda
          </Link>
          <button
            type="button"
            className={navigationEntryClassName}
            onClick={() => {
              setIsOpen(false);
              onFeedbackClick();
            }}
          >
            <MessageSquareIcon className="h-4 w-4" />
            Enviar comentario
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
