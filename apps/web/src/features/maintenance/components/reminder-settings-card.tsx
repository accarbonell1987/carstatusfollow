import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Input,
} from '@core/ui';
import type { SyntheticEvent } from 'react';

import type { SettingsFormData } from '../hooks';

import { NumberInput } from '@/shared/components';

interface ReminderSettingsCardProps {
  formData: SettingsFormData;
  isValid: boolean;
  isSaving: boolean;
  /** Without it the card is read-only: the thresholds are the owner's. */
  onFormChange?: ((formData: SettingsFormData) => void) | undefined;
  onSubmit: () => void;
}

export function ReminderSettingsCard({
  formData,
  isValid,
  isSaving,
  onFormChange,
  onSubmit,
}: ReminderSettingsCardProps) {
  const isReadOnly = !onFormChange;

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cuándo avisar</CardTitle>
        <CardDescription>
          Un service pasa a &quot;Llamar hoy&quot; cuando falta menos que esto, en km o en días.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4">
          <Field className="w-36">
            <FieldLabel htmlFor="settings-distance">Km antes</FieldLabel>
            <NumberInput
              id="settings-distance"
              value={formData.reminderDistanceWindow}
              disabled={isReadOnly}
              onChange={(value) => {
                onFormChange?.({ ...formData, reminderDistanceWindow: value });
              }}
            />
          </Field>
          <Field className="w-36">
            <FieldLabel htmlFor="settings-days">Días antes</FieldLabel>
            <Input
              id="settings-days"
              inputMode="numeric"
              value={formData.reminderDaysWindow}
              disabled={isReadOnly}
              onChange={(event) => {
                onFormChange?.({ ...formData, reminderDaysWindow: event.target.value });
              }}
            />
          </Field>
          {isReadOnly ? null : (
            <Button type="submit" variant="outline" disabled={isSaving || !isValid}>
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
