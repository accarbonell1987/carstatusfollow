import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { CalendarPlusIcon } from 'lucide-react';

import { dueStatusLabels } from '../portal.constants';
import { describeDueTarget, type PortalUpcomingService } from '../portal.types';

import { dueStatusTones } from '@/shared';
import { EmptyState, Scene, StatusBadge } from '@/shared/components';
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
          <EmptyState
            illustration="car-ready"
            title="Estás al día"
            description="No hay services pendientes para este vehículo. Te avisamos cuando toque el próximo."
          />
        ) : (
          <ul className="flex flex-col divide-y">
            {services.map((service) => (
              <li key={service.id} className="flex items-center justify-between gap-3 py-3">
                {service.status === 'overdue' ? (
                  <Scene illustration="calendar" className="size-12" />
                ) : null}
                <div className="flex min-w-0 flex-1 flex-col">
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
