import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Input,
} from '@core/ui';
import type { SyntheticEvent } from 'react';

import type { ProfileFormData } from '../account.types';

import { FormActions } from '@/shared/components';

interface ProfileCardProps {
  formData: ProfileFormData;
  canSave: boolean;
  isSaving: boolean;
  onFormChange: (formData: ProfileFormData) => void;
  onSubmit: () => void;
}

export function ProfileCard({
  formData,
  canSave,
  isSaving,
  onFormChange,
  onSubmit,
}: ProfileCardProps) {
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tus datos</CardTitle>
        <CardDescription>
          Valen en todos los talleres donde trabajás. El email es con el que entrás.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="account-name">Nombre</FieldLabel>
              <Input
                id="account-name"
                autoComplete="name"
                value={formData.name}
                onChange={(event) => {
                  onFormChange({ ...formData, name: event.target.value });
                }}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="account-email">Email</FieldLabel>
              <Input
                id="account-email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(event) => {
                  onFormChange({ ...formData, email: event.target.value });
                }}
                required
              />
              <FieldDescription>
                Si lo cambiás, la próxima vez entrás con el nuevo.
              </FieldDescription>
            </Field>
            <FormActions>
              <Button type="submit" disabled={isSaving || !canSave}>
                {isSaving ? 'Guardando…' : 'Guardar datos'}
              </Button>
            </FormActions>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
