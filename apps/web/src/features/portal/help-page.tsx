import { CircleHelpIcon } from 'lucide-react';

import { PortalHeader } from './components';
import { portalHelpSections } from './portal-help.constants';

import { HelpArticle } from '@/shared/components';

/**
 * How the portal works, for customers. It needs no session: whoever cannot get in yet is
 * exactly who needs it.
 */
export function PortalHelpPage() {
  return (
    <>
      <PortalHeader title="CarStatus" />
      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6">
        <div className="flex items-center gap-3">
          <CircleHelpIcon className="text-primary h-7 w-7 shrink-0" />
          <div>
            <h1 className="font-display text-2xl font-semibold">Cómo funciona</h1>
            <p className="text-muted-foreground text-sm">
              Seguí tu vehículo en el taller desde el celular.
            </p>
          </div>
        </div>
        <HelpArticle sections={portalHelpSections} />
      </main>
    </>
  );
}
