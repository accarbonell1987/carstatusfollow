import { CircleHelpIcon } from 'lucide-react';
import Link from 'next/link';

import { routes } from '@/shared';

/**
 * Every portal screen, signed in or not. Customers mostly arrive on a phone. The help link
 * sits here so it is reachable even from the "enter with your link" screen.
 */
export function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-muted/30 flex min-h-screen flex-col">
      <div className="flex-1">{children}</div>
      <footer className="mx-auto w-full max-w-2xl px-4 py-6">
        <Link
          href={routes.portalHelp}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <CircleHelpIcon className="h-4 w-4" />
          ¿Cómo funciona? Ayuda
        </Link>
      </footer>
    </div>
  );
}
