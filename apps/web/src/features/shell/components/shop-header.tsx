import { Button, cn, Kbd } from '@core/ui';
import {
  BotMessageSquareIcon,
  CircleHelpIcon,
  MessageSquareIcon,
  SearchIcon,
  SparklesIcon,
} from 'lucide-react';
import Link from 'next/link';

import type { NavigationGroup } from '../shell.types';

import { DesktopNavigation } from './desktop-navigation';
import { MobileNavigation } from './mobile-navigation';

import { ShopBrand } from '@/shared/components';

interface ShopHeaderProps {
  shopName: string;
  /** Shown next to the name once the owner uploads one. */
  shopLogoUrl: string | null;
  userName: string;
  roleLabel: string;
  groups: NavigationGroup[];
  /** The help center: how to use the system, step by step. */
  helpHref: string;
  isHelpActive: boolean;
  /** null when the screen is not one of the sections. */
  activeHref: string | null;
  /** Where "Nueva recepción" goes; null for a role that cannot open orders. */
  newReceptionHref: string | null;
  onSearchClick: () => void;
  /** Opens the shop assistant's chat; null for a role that cannot use it. */
  onAssistantClick: (() => void) | null;
  /** Opens the comment form for the people who build CarStatus. */
  onFeedbackClick: () => void;
}

export function ShopHeader({
  shopName,
  shopLogoUrl,
  userName,
  roleLabel,
  groups,
  helpHref,
  isHelpActive,
  activeHref,
  newReceptionHref,
  onSearchClick,
  onAssistantClick,
  onFeedbackClick,
}: ShopHeaderProps) {
  return (
    // The second bar under the core-platform hub's own: the hub already shows the
    // organization and the signed-in person, so this one carries only the shop and its
    // sections. Sticky so the menu, the search and the reception stay at hand while scrolling
    // a long order; on a phone it is a single row (menu, shop, reception, search) and help
    // moves into the menu.
    <header className="bg-background sticky top-0 z-40 border-b">
      <div className="container mx-auto flex items-center gap-2 px-4 py-2 lg:gap-6">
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
            onFeedbackClick={onFeedbackClick}
          />
          <ShopBrand name={shopName} logoUrl={shopLogoUrl} />
        </div>
        <DesktopNavigation groups={groups} activeHref={activeHref} />
        <div className="flex shrink-0 items-center gap-2 text-sm">
          {newReceptionHref ? (
            <>
              <Button size="icon" className="sm:hidden" aria-label="Nueva recepción" asChild>
                <Link href={newReceptionHref}>
                  <SparklesIcon />
                </Link>
              </Button>
              <Button className="hidden sm:inline-flex" asChild>
                <Link href={newReceptionHref}>
                  <SparklesIcon />
                  Nueva recepción
                </Link>
              </Button>
            </>
          ) : null}
          <Button
            variant="outline"
            size="icon"
            className="sm:hidden"
            aria-label="Buscar"
            onClick={onSearchClick}
          >
            <SearchIcon />
          </Button>
          <Button variant="outline" className="hidden sm:inline-flex" onClick={onSearchClick}>
            <SearchIcon />
            Buscar
            <Kbd className="hidden xl:inline-flex">Ctrl K</Kbd>
          </Button>
          {onAssistantClick ? (
            <>
              <Button
                variant="outline"
                size="icon-sm"
                className="sm:hidden"
                aria-label="Asistente"
                onClick={onAssistantClick}
              >
                <BotMessageSquareIcon />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex"
                onClick={onAssistantClick}
              >
                <BotMessageSquareIcon />
                Asistente
              </Button>
            </>
          ) : null}
          <Link
            href={helpHref}
            aria-current={isHelpActive ? 'page' : undefined}
            className={cn(
              'text-muted-foreground hover:text-foreground hidden h-9 items-center gap-1.5 rounded-md px-2.5 lg:flex',
              isHelpActive && 'bg-muted text-foreground font-medium'
            )}
          >
            <CircleHelpIcon className="h-4 w-4" />
            Ayuda
          </Link>
          {/* In the warning colour so it stands out: feedback is what the pilot is for. */}
          <Button
            variant="warning"
            size="icon"
            className="hidden lg:inline-flex"
            aria-label="Comentarios"
            title="Comentarios"
            onClick={onFeedbackClick}
          >
            <MessageSquareIcon />
          </Button>
        </div>
      </div>
    </header>
  );
}
