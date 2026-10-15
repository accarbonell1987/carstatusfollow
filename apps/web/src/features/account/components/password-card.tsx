import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
} from '@core/ui';
import type { SyntheticEvent } from 'react';

import type { PasswordFormData, PasswordFormIssue } from '../account.types';

import { MIN_PASSWORD_LENGTH } from '@/shared';
import { FormActions } from '@/shared/components';

interface PasswordCardProps {
  formData: PasswordFormData;
  issue: PasswordFormIssue;
  isSaving: boolean;
  onFormChange: (formData: PasswordFormData) => void;
  onSubmit: () => void;
}

export function PasswordCard({
  formData,
  issue,
  isSaving,
  onFormChange,
  onSubmit,
}: PasswordCardProps) {
  const setField = (key: keyof PasswordFormData, value: string) => {
    onFormChange({ ...formData, [key]: value });
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  // Hints only once the person has typed in the field they are about.
  const showTooShort = issue === 'too_short' && formData.newPassword !== '';
  const showMismatch = issue === 'mismatch' && formData.confirmPassword !== '';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contraseña</CardTitle>
        <CardDescription>
          Al cambiarla se cierran tus sesiones en otros dispositivos; en este seguís adentro.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="account-current-password">Contraseña actual</FieldLabel>
              <Input
                id="account-current-password"
                type="password"
                autoComplete="current-password"
                value={formData.currentPassword}
                onChange={(event) => {
                  setField('currentPassword', event.target.value);
                }}
                required
              />
            </Field>
            <Field data-invalid={showTooShort || undefined}>
              <FieldLabel htmlFor="account-new-password">Contraseña nueva</FieldLabel>
              <Input
                id="account-new-password"
                type="password"
                autoComplete="new-password"
                value={formData.newPassword}
                aria-invalid={showTooShort || undefined}
                onChange={(event) => {
                  setField('newPassword', event.target.value);
                }}
                required
              />
              {showTooShort ? (
                <FieldError>Tiene que tener al menos {MIN_PASSWORD_LENGTH} caracteres.</FieldError>
              ) : (
                <FieldDescription>Al menos {MIN_PASSWORD_LENGTH} caracteres.</FieldDescription>
              )}
            </Field>
            <Field data-invalid={showMismatch || undefined}>
              <FieldLabel htmlFor="account-confirm-password">Repetí la contraseña nueva</FieldLabel>
              <Input
                id="account-confirm-password"
                type="password"
                autoComplete="new-password"
                value={formData.confirmPassword}
                aria-invalid={showMismatch || undefined}
                onChange={(event) => {
                  setField('confirmPassword', event.target.value);
                }}
                required
              />
              {showMismatch ? <FieldError>Las dos contraseñas no coinciden.</FieldError> : null}
            </Field>
            <FormActions>
              <Button type="submit" disabled={isSaving || issue !== null}>
                {isSaving ? 'Guardando…' : 'Cambiar contraseña'}
              </Button>
            </FormActions>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
