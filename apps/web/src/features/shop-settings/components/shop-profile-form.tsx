import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
} from '@core/ui';
import type { SyntheticEvent } from 'react';

import type { ShopFormData } from '../shop-settings.types';

import { LocationMap } from '@/components';
import { FormActions } from '@/shared/components';
import type { ShopLocation } from '@/types/entities';

interface ShopProfileFormProps {
  formData: ShopFormData;
  /** The point the location box holds, when it is a valid one. */
  location: ShopLocation | null;
  isValid: boolean;
  isSaving: boolean;
  /** Without it the form is read-only: what customers see is the owner's call. */
  onFormChange?: ((formData: ShopFormData) => void) | undefined;
  onSubmit: () => void;
}

const fields = [
  { key: 'name', label: 'Nombre', placeholder: 'Taller Ejemplo' },
  { key: 'slogan', label: 'Slogan', placeholder: 'Todo en un solo lugar' },
  { key: 'address', label: 'Dirección', placeholder: 'Calle 123 casi Otra' },
  { key: 'phone', label: 'Teléfono', placeholder: '0981 123-456' },
] as const satisfies readonly { key: keyof ShopFormData; label: string; placeholder: string }[];

export function ShopProfileForm({
  formData,
  location,
  isValid,
  isSaving,
  onFormChange,
  onSubmit,
}: ShopProfileFormProps) {
  const isReadOnly = !onFormChange;

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lo que ven tus clientes</CardTitle>
        <CardDescription>
          Aparece en el portal de clientes y en el historial en PDF.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {fields.map(({ key, label, placeholder }) => (
            <Field key={key}>
              <FieldLabel htmlFor={`shop-${key}`}>{label}</FieldLabel>
              <Input
                id={`shop-${key}`}
                value={formData[key]}
                placeholder={placeholder}
                disabled={isReadOnly}
                onChange={(event) => {
                  onFormChange?.({ ...formData, [key]: event.target.value });
                }}
              />
            </Field>
          ))}
          <Field>
            <FieldLabel htmlFor="shop-location">Ubicación en el mapa</FieldLabel>
            <Input
              id="shop-location"
              value={formData.location}
              placeholder="-25.304, -57.631"
              inputMode="decimal"
              disabled={isReadOnly}
              aria-invalid={formData.location.trim() !== '' && !location}
              onChange={(event) => {
                onFormChange?.({ ...formData, location: event.target.value });
              }}
            />
            <FieldDescription>
              En Google Maps, tocá el taller con el botón derecho y copiá los números. Vacío: sin
              mapa.
            </FieldDescription>
          </Field>
          {location ? (
            <LocationMap
              latitude={location.latitude}
              longitude={location.longitude}
              label={formData.name}
            />
          ) : null}
          {isReadOnly ? null : (
            <FormActions>
              <Button type="submit" disabled={isSaving || !isValid}>
                {isSaving ? 'Guardando…' : 'Guardar'}
              </Button>
            </FormActions>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
