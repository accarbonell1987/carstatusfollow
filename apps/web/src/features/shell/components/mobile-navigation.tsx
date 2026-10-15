/**
 * The navigation on narrow screens: a menu button that opens a side panel with each
 * group as a labeled section. The panel closes as soon as a section is picked.
 */
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@core/ui';
import { MenuIcon } from 'lucide-react';
import { useState } from 'react';

import { getGroupBadge, type NavigationGroup } from '../shell.types';

import { NavigationBadge, NavigationLink } from './navigation-link';

interface MobileNavigationProps {
  shopName: string;
  groups: NavigationGroup[];
  activeHref: string | null;
}

export function MobileNavigation({ shopName, groups, activeHref }: MobileNavigationProps) {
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
      <SheetContent side="left" className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{shopName}</SheetTitle>
          <SheetDescription className="sr-only">Secciones del taller</SheetDescription>
        </SheetHeader>
        <nav className="mt-4 flex flex-col gap-4" aria-label="Secciones">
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
      </SheetContent>
    </Sheet>
  );
}
