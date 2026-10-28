import {
  Button,
  CardContent,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@core/ui';
import { SaveIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { currencyOptions, timezoneOptions, withCurrent } from '../shop-settings.constants';
import { isValidEmail, type ShopFormData } from '../shop-settings.types';

import { LocationMap } from '@/components';
import { CollapsibleCard, DictatedInput, FormActions } from '@/shared/components';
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
  { key: 'slogan', label: 'Slogan', placeholder: 'Todo en un solo lugar', type: 'text' },
  { key: 'address', label: 'Dirección', placeholder: 'Calle 123 casi Otra', type: 'text' },
  { key: 'phone', label: 'Teléfono', placeholder: '0981 123-456', type: 'tel' },
  { key: 'email', label: 'Email de contacto', placeholder: 'hola@taller.com', type: 'email' },
  { key: 'website', label: 'Sitio web', placeholder: 'taller.com', type: 'url' },
] as const satisfies readonly {
  key: keyof ShopFormData;
  label: string;
  placeholder: string;
  type: string;
}[];

const selects = [
  {
    key: 'currency',
    label: 'Moneda',
    options: currencyOptions,
    description: 'Cómo se escriben los montos de órdenes, reparaciones y el PDF.',
  },
  {
    key: 'timezone',
    label: 'Zona horaria',
    options: timezoneOptions,
    description: 'La hora de los turnos en los emails y el día de hoy en el tablero.',
  },
] as const satisfies readonly {
  key: keyof ShopFormData;
  label: string;
  options: readonly { value: string; label: string }[];
  description: string;
}[];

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
    <CollapsibleCard
      title="Lo que ven tus clientes"
      description="Aparece en el portal de clientes, al pie de los emails y en el historial en PDF. El nombre del taller es el de tu organización: se cambia en Corehub, en Organización."
      summary={
        [formData.address, formData.phone, formData.email]
          .filter((part) => part.trim() !== '')
          .join(' · ') || 'Sin datos de contacto todavía'
      }
    >
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {fields.map(({ key, label, placeholder, type }) => (
            <Field key={key}>
              <FieldLabel htmlFor={`shop-${key}`}>{label}</FieldLabel>
              <DictatedInput
                id={`shop-${key}`}
                type={type}
                value={formData[key]}
                placeholder={placeholder}
                disabled={isReadOnly}
                aria-invalid={key === 'email' && !isValidEmail(formData.email)}
                onChange={(value) => {
                  onFormChange?.({ ...formData, [key]: value });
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
          {selects.map(({ key, label, options, description }) => (
            <Field key={key}>
              <FieldLabel htmlFor={`shop-${key}`}>{label}</FieldLabel>
              <Select
                value={formData[key]}
                disabled={isReadOnly}
                onValueChange={(value) => {
                  onFormChange?.({ ...formData, [key]: value });
                }}
              >
                <SelectTrigger id={`shop-${key}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {withCurrent(options, formData[key]).map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>{description}</FieldDescription>
            </Field>
          ))}
          {isReadOnly ? null : (
            <FormActions>
              <Button type="submit" disabled={isSaving || !isValid}>
                <SaveIcon />
                {isSaving ? 'Guardando…' : 'Guardar'}
              </Button>
            </FormActions>
          )}
        </form>
      </CardContent>
    </CollapsibleCard>
  );
}
