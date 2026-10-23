'use client';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Switch,
  cn,
} from '@core/ui';
import { SendIcon } from 'lucide-react';

import type { ActivityEntry } from '../order-activity';
import { formatStageDate } from '../order-stages';

interface OrderActivityCardProps {
  entries: ActivityEntry[];
  /** Whether the shop's plan has customer notices; without them the switch is not shown. */
  hasNotices: boolean;
  isNotifyOn: boolean;
  /** Why the switch is locked; null when it can be flipped. */
  notifyBlockReason: string | null;
  isSaving: boolean;
  isSending: boolean;
  onNotifyChange?: ((isOn: boolean) => void) | undefined;
  /** Missing when the person can't change the order, or the order no longer takes notices. */
  onSend?: (() => void) | undefined;
}

/** What happened on the order, newest first, with the switch that tells the customer. */
export function OrderActivityCard({
  entries,
  hasNotices,
  isNotifyOn,
  notifyBlockReason,
  isSaving,
  isSending,
  onNotifyChange,
  onSend,
}: OrderActivityCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 space-y-0">
        <CardTitle>Actividad</CardTitle>
        {hasNotices ? (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Field orientation="horizontal" className="w-auto">
              <Switch
                id="order-notify-customer"
                checked={isNotifyOn}
                disabled={!onNotifyChange || isSaving}
                onCheckedChange={(checked) => {
                  onNotifyChange?.(checked);
                }}
              />
              <div className="flex flex-col">
                <FieldLabel htmlFor="order-notify-customer">
                  Avisar al cliente en esta orden
                </FieldLabel>
                {notifyBlockReason ? (
                  <span className="text-muted-foreground text-xs">{notifyBlockReason}</span>
                ) : null}
              </div>
            </Field>
            {onSend ? (
              <Button size="sm" variant="outline" onClick={onSend} disabled={isSending}>
                <SendIcon />
                {isSending ? 'Enviando…' : 'Enviar aviso ahora'}
              </Button>
            ) : null}
          </div>
        ) : null}
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-muted-foreground text-sm">Todavía no pasó nada en esta orden.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {entries.map((entry, index) => (
              <li key={entry.id} className="flex items-start gap-3 text-sm">
                <span
                  className={cn(
                    'mt-1.5 size-2 shrink-0 rounded-full',
                    index === 0 ? 'bg-primary' : 'bg-muted-foreground/40'
                  )}
                  aria-hidden
                />
                <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-4">
                  <span className={index === 0 ? 'font-medium' : undefined}>{entry.text}</span>
                  <span className="text-muted-foreground">
                    {entry.who ? `${entry.who} · ` : ''}
                    {formatStageDate(entry.at)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
