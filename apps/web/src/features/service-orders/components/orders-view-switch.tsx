import { cn } from '@core/ui';
import { SquareKanbanIcon, ListIcon } from 'lucide-react';
import Link from 'next/link';

import { routes } from '@/shared';

const views = [
  { href: routes.serviceOrders, label: 'Lista', icon: ListIcon },
  { href: routes.serviceOrderBoard, label: 'Tablero', icon: SquareKanbanIcon },
] as const;

/** Lista and Tablero are two pages over the same orders; this moves between them. */
export function OrdersViewSwitch({ active }: { active: 'list' | 'board' }) {
  const activeHref = active === 'list' ? routes.serviceOrders : routes.serviceOrderBoard;

  return (
    <nav className="bg-muted inline-flex rounded-md p-0.5" aria-label="Vista de órdenes">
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
