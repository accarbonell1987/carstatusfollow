import { WrenchIcon } from 'lucide-react';

import { SiteFooter } from '@/shared/components';

/**
 * The legal pages' frame. Open without a session to staff and customers alike, so it carries
 * neither the shop's navigation nor the portal's: just the product name and the footer.
 */
export function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-muted/30 flex min-h-screen flex-col">
      <header className="bg-background border-b">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4 font-semibold">
          <WrenchIcon className="text-primary h-5 w-5 shrink-0" />
          CarStatus
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
