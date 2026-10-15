import { Button } from '@core/ui';
import { LogOutIcon, WrenchIcon } from 'lucide-react';
import Link from 'next/link';

import { routes } from '@/shared';

interface PortalHeaderProps {
  /** The shop's name once the customer is signed in; the product name before. */
  title: string;
  onSignOut?: (() => void) | undefined;
  isSigningOut?: boolean | undefined;
}

export function PortalHeader({ title, onSignOut, isSigningOut = false }: PortalHeaderProps) {
  return (
    <header className="bg-background border-b">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-4">
        <Link href={routes.portal} className="flex min-w-0 items-center gap-2 font-semibold">
          <WrenchIcon className="text-primary h-5 w-5 shrink-0" />
          <span className="truncate">{title}</span>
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
