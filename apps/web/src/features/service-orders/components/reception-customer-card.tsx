import { Badge, Card, CardContent, CardHeader, CardTitle } from '@core/ui';

import { InitialsAvatar, WhatsAppButton } from '@/shared/components';
import type { Customer } from '@/types/entities';

interface ReceptionCustomerCardProps {
  /** The vehicle's owner; null until the vehicle is picked and loaded. */
  customer: Customer | null;
  /** What to tell them on WhatsApp that the vehicle came in. */
  message: string;
}

/** Who owns the vehicle and whether they can be told how it goes. */
export function ReceptionCustomerCard({ customer, message }: ReceptionCustomerCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Cliente
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {customer ? (
          <>
            <div className="flex items-center gap-3">
              <InitialsAvatar name={customer.name} />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">{customer.name}</span>
                {customer.phone ? (
                  <span className="text-muted-foreground text-xs">{customer.phone}</span>
                ) : null}
                {customer.email ? (
                  <span className="text-muted-foreground truncate text-xs">{customer.email}</span>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {customer.notifyOptIn && customer.email ? (
                <Badge variant="outline" className="bg-success/15 text-success border-transparent">
                  Recibe avisos
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-muted text-muted-foreground border-transparent"
                >
                  Sin avisos por mail
                </Badge>
              )}
              <Badge
                variant="outline"
                className="bg-muted text-muted-foreground border-transparent"
              >
                {customer.vehicleCount === 1
                  ? '1 vehículo'
                  : `${String(customer.vehicleCount)} vehículos`}
              </Badge>
              <span className="ml-auto">
                <WhatsAppButton phone={customer.phone} message={message} />
              </span>
            </div>
          </>
        ) : (
          <p className="text-muted-foreground text-sm">Aparece al elegir el vehículo.</p>
        )}
      </CardContent>
    </Card>
  );
}
