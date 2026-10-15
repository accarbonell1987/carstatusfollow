import { cn } from '@core/ui';
import { ListChecksIcon, PhoneCallIcon } from 'lucide-react';
import Link from 'next/link';

import { routes } from '@/shared';

const views = [
  { href: routes.maintenance, label: 'Recordatorios', icon: PhoneCallIcon },
  { href: routes.maintenancePlans, label: 'Planes', icon: ListChecksIcon },
] as const;

/** The call list and the plans behind it are two pages; this moves between them. */
export function MaintenanceViewSwitch({ active }: { active: 'reminders' | 'plans' }) {
  const activeHref = active === 'reminders' ? routes.maintenance : routes.maintenancePlans;

  return (
    <nav className="bg-muted inline-flex rounded-md p-0.5" aria-label="Vista de mantenimiento">
      {views.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === activeHref ? 'page' : undefined}
          className={cn(
            'text-muted-foreground flex items-center gap-1.5 rounded px-3 py-1 text-sm',
            href === activeHref && 'bg-background text-foreground shadow-xs'
          )}
        >
          <Icon className="h-4 w-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
