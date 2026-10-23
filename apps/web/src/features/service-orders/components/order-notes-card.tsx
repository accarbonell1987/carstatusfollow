'use client';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@core/ui';

import type { OrderDetailsFormData } from '../order-details';

import { describeAutosaveStatus, type AutosaveStatus } from '@/shared';
import { DictatedTextarea, NumberInput } from '@/shared/components';

interface OrderNotesCardProps {
  form: OrderDetailsFormData;
  status: AutosaveStatus;
  isOdometerValid: boolean;
  /** Missing when the person can't change the order: they read the notes without editing. */
  onChange?: ((form: OrderDetailsFormData) => void) | undefined;
  /** Saves what is waiting now: the person left the field or the tab. */
  onFlush: () => void;
  onRetry: () => void;
}

const fields: { key: 'complaint' | 'diagnosis' | 'notes'; label: string }[] = [
  { key: 'complaint', label: 'Qué pide el cliente' },
  { key: 'diagnosis', label: 'Diagnóstico' },
  { key: 'notes', label: 'Notas internas' },
];

/** What the customer asked for, what the shop found and internal notes; they save as you type. */
export function OrderNotesCard({
  form,
  status,
  isOdometerValid,
  onChange,
  onFlush,
  onRetry,
}: OrderNotesCardProps) {
  const statusText = isOdometerValid
    ? describeAutosaveStatus(status)
    : 'Revisá el kilometraje: no se guarda así';

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle>Notas</CardTitle>
        {onChange && statusText ? (
          <p
            className={
              status === 'error' || !isOdometerValid
                ? 'text-destructive flex items-center gap-2 text-sm'
                : 'text-muted-foreground flex items-center gap-2 text-sm'
            }
            role="status"
          >
            {statusText}
            {status === 'error' && isOdometerValid ? (
              <Button variant="ghost" size="sm" onClick={onRetry}>
                Reintentar
              </Button>
            ) : null}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Field className="sm:max-w-56">
          <FieldLabel htmlFor="order-detail-odometer">Kilometraje al ingresar</FieldLabel>
          <NumberInput
            id="order-detail-odometer"
            value={form.odometerIn}
            suffix="km"
            readOnly={!onChange}
            onChange={(value) => {
              onChange?.({ ...form, odometerIn: value });
            }}
            onBlur={onFlush}
          />
        </Field>
        <Tabs defaultValue="complaint" onValueChange={onFlush}>
          <TabsList>
            {fields.map((field) => (
              <TabsTrigger key={field.key} value={field.key}>
                {field.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {fields.map((field) => (
            <TabsContent key={field.key} value={field.key}>
              <DictatedTextarea
                id={`order-detail-${field.key}`}
                aria-label={field.label}
                rows={5}
                value={form[field.key]}
                readOnly={!onChange}
                onChange={(value) => {
                  onChange?.({ ...form, [field.key]: value });
                }}
                onBlur={onFlush}
              />
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
