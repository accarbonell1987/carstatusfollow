import { Button } from '@core/ui';
import { LogOutIcon } from 'lucide-react';
import Link from 'next/link';

import { routes } from '@/shared';
import { ShopBrand } from '@/shared/components';

interface PortalHeaderProps {
  /** The shop's name once the customer is signed in; the product name before. */
  title: string;
  /** The shop's logo, once the page knows which shop it is. */
  logoUrl?: string | null | undefined;
  onSignOut?: (() => void) | undefined;
  isSigningOut?: boolean | undefined;
}

export function PortalHeader({
  title,
  logoUrl = null,
  onSignOut,
  isSigningOut = false,
}: PortalHeaderProps) {
  return (
    <header className="bg-background border-b">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-4">
        <Link href={routes.portal} className="min-w-0">
          <ShopBrand name={title} logoUrl={logoUrl} />
        </Link>
        {onSignOut ? (
          <Button variant="ghost" size="sm" onClick={onSignOut} disabled={isSigningOut}>
            <LogOutIcon />
            Salir
          </Button>
        ) : null}
      </div>
    </header>
  );
}
