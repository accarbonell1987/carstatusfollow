import { Card, CardContent, CardHeader, CardTitle } from '@core/ui';

import { dueStatusTones } from '@/shared';
import { NomenclatorText, StatusBadge } from '@/shared/components';
import type { MaintenanceDue } from '@/types/entities';

const numberFormat = new Intl.NumberFormat('es-AR');

/** "2027-04-14" → "14/04/2027". */
const toShownDate = (day: string) => day.split('-').reverse().join('/');

/** The services the vehicle has coming, from the shop's maintenance plans. */
export function UpcomingCard({ dues }: { dues: MaintenanceDue[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Próximos services</CardTitle>
      </CardHeader>
      <CardContent>
        {dues.length === 0 ? (
          <p className="text-muted-foreground text-sm">No tiene services agendados.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {dues.map((due) => {
              const targets = [
                due.dueOdometer === null ? null : `a los ${numberFormat.format(due.dueOdometer)}`,
                due.dueDate === null ? null : `el ${toShownDate(due.dueDate)}`,
              ].filter((target): target is string => target !== null);
              return (
                <li key={due.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="font-medium">{due.serviceType.name}</span>{' '}
                    {targets.join(' o ')}
                  </span>
                  <StatusBadge tone={dueStatusTones[due.status]}>
                    <NomenclatorText group="VEN" code={due.status} />
                  </StatusBadge>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
