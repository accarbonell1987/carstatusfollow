import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { CalendarPlusIcon } from 'lucide-react';

import { dueStatusLabels } from '../portal.constants';
import { describeDueTarget, type PortalUpcomingService } from '../portal.types';

import { dueStatusTones } from '@/shared';
import { StatusBadge } from '@/shared/components';
import type { UsageUnit } from '@/types/entities';

interface UpcomingServicesCardProps {
  services: PortalUpcomingService[];
  usageUnit: UsageUnit;
  /** Asks for a visit for this service. */
  onRequest: (service: PortalUpcomingService) => void;
}

export function UpcomingServicesCard({
  services,
  usageUnit,
  onRequest,
}: UpcomingServicesCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Próximos services</CardTitle>
      </CardHeader>
      <CardContent>
        {services.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            El taller todavía no tiene services programados para este vehículo.
          </p>
        ) : (
          <ul className="flex flex-col divide-y">
            {services.map((service) => (
              <li key={service.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex flex-col">
                  <span className="font-medium">{service.serviceType.name}</span>
                  <span className="text-muted-foreground text-sm">
                    {describeDueTarget(service, usageUnit)}
                  </span>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <StatusBadge tone={dueStatusTones[service.status]}>
                    {dueStatusLabels[service.status]}
                  </StatusBadge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onRequest(service);
                    }}
                  >
                    <CalendarPlusIcon />
                    Pedir turno
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
