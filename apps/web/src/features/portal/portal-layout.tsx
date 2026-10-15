import { CircleHelpIcon } from 'lucide-react';
import Link from 'next/link';

import { routes } from '@/shared';
import { SiteFooter } from '@/shared/components';

/**
 * Every portal screen, signed in or not. Customers mostly arrive on a phone. The help link
 * sits in the footer so it is reachable even from the "enter with your link" screen.
 */
export function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-muted/30 flex min-h-screen flex-col">
      <div className="flex-1">{children}</div>
      <SiteFooter>
        <Link
          href={routes.portalHelp}
          className="hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <CircleHelpIcon className="h-4 w-4" />
          ¿Cómo funciona? Ayuda
        </Link>
      </SiteFooter>
    </div>
  );
}
