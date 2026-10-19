'use client';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Textarea,
} from '@core/ui';

import type { OrderDetailsFormData } from '../hooks';

import { FormActions } from '@/shared/components';

interface OrderNotesCardProps {
  form: OrderDetailsFormData;
  isDirty: boolean;
  isValid: boolean;
  isSaving: boolean;
  onChange: (form: OrderDetailsFormData) => void;
  onSave: () => void;
}

/** What the customer asked for, what the shop found, and internal notes. */
export function OrderNotesCard({
  form,
  isDirty,
  isValid,
  isSaving,
  onChange,
  onSave,
}: OrderNotesCardProps) {
  const fields: { key: 'complaint' | 'diagnosis' | 'notes'; label: string }[] = [
    { key: 'complaint', label: 'Qué pide el cliente' },
    { key: 'diagnosis', label: 'Diagnóstico' },
    { key: 'notes', label: 'Notas internas' },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Detalle</CardTitle>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field className="sm:max-w-56">
            <FieldLabel htmlFor="order-detail-odometer">Kilometraje al ingresar</FieldLabel>
            <Input
              id="order-detail-odometer"
              inputMode="numeric"
              value={form.odometerIn}
              onChange={(event) => {
                onChange({ ...form, odometerIn: event.target.value });
              }}
            />
          </Field>
          {fields.map((field) => (
            <Field key={field.key}>
              <FieldLabel htmlFor={`order-detail-${field.key}`}>{field.label}</FieldLabel>
              <Textarea
                id={`order-detail-${field.key}`}
                rows={3}
                value={form[field.key]}
                onChange={(event) => {
                  onChange({ ...form, [field.key]: event.target.value });
                }}
              />
            </Field>
          ))}
          <FormActions>
            <Button onClick={onSave} disabled={!isDirty || !isValid || isSaving}>
              {isSaving ? 'Guardando…' : 'Guardar detalle'}
            </Button>
          </FormActions>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
