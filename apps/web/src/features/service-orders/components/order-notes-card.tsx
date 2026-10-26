'use client';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@core/ui';
import { SparklesIcon } from 'lucide-react';

import { MAX_DIAGNOSIS_LENGTH } from '../diagnosis-suggestion';
import type { OrderDetailsFormData } from '../order-details';

import { describeAutosaveStatus, type AutosaveStatus, type DictationProfileId } from '@/shared';
import { DictatedTextarea, NumberInput } from '@/shared/components';

/** "Completar con IA" in the Diagnóstico tab. */
interface DiagnosisAssistantProps {
  /** There is a diagnosis to complete and nothing is running. */
  canRun: boolean;
  isRunning: boolean;
  /** The diagnosis is longer than what the assistant takes. */
  isTooLong: boolean;
  onComplete: () => void;
}

interface OrderNotesCardProps {
  form: OrderDetailsFormData;
  status: AutosaveStatus;
  isOdometerValid: boolean;
  /** Missing when the person can't change the order: they read the notes without editing. */
  onChange?: ((form: OrderDetailsFormData) => void) | undefined;
  /** Saves what is waiting now: the person left the field or the tab. */
  onFlush: () => void;
  onRetry: () => void;
  /** Present only where the shop has the assistant and the person may change the order. */
  diagnosisAssistant?: DiagnosisAssistantProps | undefined;
}

const fields: {
  key: 'complaint' | 'diagnosis' | 'notes';
  label: string;
  /** The view the dictation is read for, so the transcriber hears its words in context. */
  profile?: DictationProfileId;
}[] = [
  { key: 'complaint', label: 'Qué pide el cliente' },
  { key: 'diagnosis', label: 'Diagnóstico', profile: 'diagnosis' },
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
  diagnosisAssistant,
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
                {...(field.profile ? { profile: field.profile } : {})}
                rows={5}
                value={form[field.key]}
                readOnly={!onChange}
                onChange={(value) => {
                  onChange?.({ ...form, [field.key]: value });
                }}
                onBlur={onFlush}
              />
              {field.key === 'diagnosis' && diagnosisAssistant ? (
                <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                  {diagnosisAssistant.isTooLong ? (
                    <p className="text-muted-foreground mr-auto text-xs">
                      Es muy largo para completarlo con IA (máximo {String(MAX_DIAGNOSIS_LENGTH)}{' '}
                      caracteres).
                    </p>
                  ) : null}
                  <Button
                    type="button"
                    disabled={!diagnosisAssistant.canRun}
                    onClick={diagnosisAssistant.onComplete}
                  >
                    {diagnosisAssistant.isRunning ? <Spinner /> : <SparklesIcon />}
                    {diagnosisAssistant.isRunning ? 'Pensando…' : 'Completar con IA'}
                  </Button>
                </div>
              ) : null}
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
