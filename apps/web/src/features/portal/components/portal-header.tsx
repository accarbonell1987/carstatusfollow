import { Button } from '@core/ui';
import { LogOutIcon } from 'lucide-react';
import Link from 'next/link';

import { ShopWhatsAppButton } from './shop-whatsapp-button';

import { routes } from '@/shared';
import { InitialsAvatar, ShopBrand } from '@/shared/components';

interface PortalHeaderProps {
  /** The shop's name once the customer is signed in; the product name before. */
  title: string;
  /** The shop's logo, once the page knows which shop it is. */
  logoUrl?: string | null | undefined;
  /** The shop's slogan, under its name. */
  subtitle?: string | null | undefined;
  /** Who is signed in; their initials sit next to "Salir". */
  customerName?: string | undefined;
  /** From `shopWhatsAppLink`: the shop one tap away. */
  whatsAppHref?: string | null | undefined;
  onSignOut?: (() => void) | undefined;
  isSigningOut?: boolean | undefined;
}

/** The shop's own page: its logo and name on the left, WhatsApp and the customer on the right. */
export function PortalHeader({
  title,
  logoUrl = null,
  subtitle = null,
  customerName,
  whatsAppHref = null,
  onSignOut,
  isSigningOut = false,
}: PortalHeaderProps) {
  return (
    <header className="bg-background border-b">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
        <Link href={routes.portal} className="flex min-w-0 flex-col">
          <ShopBrand name={title} logoUrl={logoUrl} />
          {subtitle ? (
            <span className="text-muted-foreground truncate text-xs">{subtitle}</span>
          ) : null}
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <ShopWhatsAppButton href={whatsAppHref} />
          {customerName ? (
            <span className="flex items-center gap-2 border-l pl-3">
              <InitialsAvatar name={customerName} size="sm" />
              <span className="hidden text-sm sm:inline">{customerName.split(' ')[0]}</span>
            </span>
          ) : null}
          {onSignOut ? (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onSignOut}
              disabled={isSigningOut}
              aria-label="Salir"
              title="Salir"
            >
              <LogOutIcon />
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
