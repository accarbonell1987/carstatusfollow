'use client';

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Switch,
} from '@core/ui';
import { SendIcon } from 'lucide-react';

import { noticeStatusLabels } from '@/shared';
import type { CustomerNotice } from '@/types/entities';

interface OrderNoticesCardProps {
  notices: CustomerNotice[];
  isNotifyOn: boolean;
  isSaving: boolean;
  isSending: boolean;
  /** Missing when the person can't change the order, or the order no longer takes notices. */
  onNotifyChange?: ((isOn: boolean) => void) | undefined;
  onSend?: (() => void) | undefined;
}

const sentAtFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' });

function describeSender(notice: CustomerNotice): string {
  if (notice.trigger === 'auto') {
    return 'automático';
  }
  return notice.sentBy ? `lo mandó ${notice.sentBy.name}` : 'a pedido';
}

/** Whether status changes email the customer, the button to tell them now, and what went out. */
export function OrderNoticesCard({
  notices,
  isNotifyOn,
  isSaving,
  isSending,
  onNotifyChange,
  onSend,
}: OrderNoticesCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Avisos al cliente</CardTitle>
          <CardDescription>
            Mails al cliente cuando la orden cambia de estado, según lo que elegiste en Taller.
          </CardDescription>
        </div>
        {onSend ? (
          <Button size="sm" variant="outline" onClick={onSend} disabled={isSending}>
            <SendIcon />
            {isSending ? 'Enviando…' : 'Enviar aviso ahora'}
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Field orientation="horizontal">
          <Switch
            id="order-notify-customer"
            checked={isNotifyOn}
            disabled={!onNotifyChange || isSaving}
            onCheckedChange={(checked) => {
              onNotifyChange?.(checked);
            }}
          />
          <FieldLabel htmlFor="order-notify-customer">Avisar al cliente en esta orden</FieldLabel>
        </Field>
        {notices.length === 0 ? (
          <p className="text-muted-foreground text-sm">Todavía no se le mandó ningún aviso.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {notices.map((notice) => (
              <li key={notice.id} className="flex flex-wrap justify-between gap-x-4">
                <span>
                  {noticeStatusLabels[notice.status]} · {notice.recipient}
                </span>
                <span className="text-muted-foreground">
                  {sentAtFormat.format(new Date(notice.createdAt))} · {describeSender(notice)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
