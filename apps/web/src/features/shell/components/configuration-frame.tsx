import type { NavigationGroup } from '../shell.types';

import { NavigationLink } from './navigation-link';

interface ConfigurationFrameProps {
  /** The Configuración group as the person sees it: plan and role already applied. */
  group: NavigationGroup;
  activeHref: string | null;
  children: React.ReactNode;
}

/**
 * The screens the owner sets up once (shop, catalog, templates, plans, team) share a side
 * navigation on a wide screen, so moving between them feels like one place. On a phone the
 * menu already lists them.
 */
export function ConfigurationFrame({ group, activeHref, children }: ConfigurationFrameProps) {
  return (
    <div className="mx-auto flex w-full max-w-7xl gap-2 lg:px-4">
      <nav aria-label={group.label} className="hidden w-52 shrink-0 flex-col gap-1 py-8 lg:flex">
        <p className="text-muted-foreground px-2.5 pb-2 text-xs font-semibold tracking-wide uppercase">
          {group.label}
        </p>
        {group.items.map((item) => (
          <NavigationLink key={item.href} item={item} isActive={item.href === activeHref} />
        ))}
      </nav>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
