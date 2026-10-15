'use client';

import { Field, FieldDescription, FieldLabel, Input } from '@core/ui';

import { MIN_PASSWORD_LENGTH } from '@/shared';

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (password: string) => void;
}

/**
 * A password the owner types to hand over in person, so it shows as text: there is nobody to
 * hide it from, and a typo would lock the member out.
 */
export function PasswordField({ id, label, value, onChange }: PasswordFieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        required
        minLength={MIN_PASSWORD_LENGTH}
      />
      <FieldDescription>
        Al menos {MIN_PASSWORD_LENGTH} caracteres. Después la persona la puede cambiar desde Mi
        cuenta.
      </FieldDescription>
    </Field>
  );
}
