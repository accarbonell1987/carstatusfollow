import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldError,
  FieldLabel,
  Input,
} from '@core/ui';
import type { SyntheticEvent } from 'react';

import type { SettingsFormData } from '../hooks';
import { validateReminderSettings } from '../maintenance.types';

import { useSubmitAttempt } from '@/shared';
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
  isSaving,
  onFormChange,
  onSubmit,
}: ReminderSettingsCardProps) {
  const isReadOnly = !onFormChange;
  const { errors, submit } = useSubmitAttempt(!isReadOnly, validateReminderSettings(formData));

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, {
      reminderDistanceWindow: 'settings-distance',
      reminderDaysWindow: 'settings-days',
    });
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
        <form noValidate onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4">
          <Field className="w-36">
            <FieldLabel htmlFor="settings-distance" required>
              Km antes
            </FieldLabel>
            <NumberInput
              id="settings-distance"
              aria-invalid={!!errors.reminderDistanceWindow}
              value={formData.reminderDistanceWindow}
              disabled={isReadOnly}
              onChange={(value) => {
                onFormChange?.({ ...formData, reminderDistanceWindow: value });
              }}
            />
            <FieldError>{errors.reminderDistanceWindow}</FieldError>
          </Field>
          <Field className="w-36">
            <FieldLabel htmlFor="settings-days" required>
              Días antes
            </FieldLabel>
            <Input
              id="settings-days"
              aria-invalid={!!errors.reminderDaysWindow}
              inputMode="numeric"
              value={formData.reminderDaysWindow}
              disabled={isReadOnly}
              onChange={(event) => {
                onFormChange?.({ ...formData, reminderDaysWindow: event.target.value });
              }}
            />
            <FieldError>{errors.reminderDaysWindow}</FieldError>
          </Field>
          {isReadOnly ? null : (
            <Button type="submit" variant="outline" disabled={isSaving}>
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
