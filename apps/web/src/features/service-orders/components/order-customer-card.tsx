import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { InfoIcon, LinkIcon } from 'lucide-react';
import Link from 'next/link';

import { routes } from '@/shared';
import { InitialsAvatar, WhatsAppButton } from '@/shared/components';

interface OrderCustomerCardProps {
  customer: { name: string; phone: string | null };
  /** Undefined while the customer's email is still loading: no warning until it is known. */
  email: string | null | undefined;
  /** What to tell the customer about the order; the button opens WhatsApp with it. */
  customerMessage: string;
  /** Opens the customer's portal link to copy or send. */
  onSharePortal?: (() => void) | undefined;
}

/** Who to call, and a warning when nobody can tell them the vehicle is ready. */
export function OrderCustomerCard({
  customer,
  email,
  customerMessage,
  onSharePortal,
}: OrderCustomerCardProps) {
  const isUnreachable = email !== undefined && !customer.phone && !email;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Cliente
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <InitialsAvatar name={customer.name} />
          <div className="flex min-w-0 flex-col">
            <span className="font-medium">{customer.name}</span>
            {customer.phone ? (
              <span className="text-muted-foreground text-sm">{customer.phone}</span>
            ) : null}
            {email ? (
              <span className="text-muted-foreground text-sm break-all">{email}</span>
            ) : null}
          </div>
        </div>
        {isUnreachable ? (
          <div className="bg-muted flex flex-col gap-2 rounded-lg p-3 text-sm">
            <p className="flex gap-2">
              <InfoIcon className="text-muted-foreground mt-0.5 size-4 shrink-0" />
              Sin teléfono ni mail: no se le puede avisar que el auto está listo.
            </p>
            <Button variant="outline" size="sm" asChild className="self-start">
              <Link href={routes.customers}>Agregar teléfono</Link>
            </Button>
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          <WhatsAppButton phone={customer.phone} message={customerMessage} />
          {onSharePortal ? (
            <Button variant="outline" size="sm" onClick={onSharePortal}>
              <LinkIcon />
              Link del portal
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
