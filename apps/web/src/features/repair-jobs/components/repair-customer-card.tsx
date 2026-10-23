import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { LinkIcon } from 'lucide-react';

import type { RepairJob } from '../repair-jobs.types';

import { InitialsAvatar, WhatsAppButton } from '@/shared/components';

interface RepairCustomerCardProps {
  job: RepairJob;
  /** What to tell the customer about the repair; the button opens WhatsApp with it. */
  customerMessage: string;
  /** Opens the customer's portal link; left out without the portal in the plan. */
  onSharePortal?: (() => void) | undefined;
}

/** Who the repair is for, how to reach them and what they see of it in the portal. */
export function RepairCustomerCard({
  job,
  customerMessage,
  onSharePortal,
}: RepairCustomerCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Cliente
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <InitialsAvatar name={job.customer.name} />
          <div className="flex min-w-0 flex-col">
            <span className="font-medium">{job.customer.name}</span>
            {job.customer.phone ? (
              <span className="text-muted-foreground text-sm">{job.customer.phone}</span>
            ) : null}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <WhatsAppButton phone={job.customer.phone} message={customerMessage} />
          {onSharePortal ? (
            <Button variant="outline" size="sm" onClick={onSharePortal}>
              <LinkIcon />
              Link del portal
            </Button>
          ) : null}
        </div>
        {onSharePortal ? (
          <p className="text-muted-foreground text-xs">
            {job.areCostsVisible
              ? 'En el portal ve las etapas y los montos.'
              : 'En el portal ve las etapas, sin los montos.'}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
