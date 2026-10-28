import {
  Alert,
  AlertDescription,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Input,
} from '@core/ui';
import { TriangleAlertIcon } from 'lucide-react';

import type { AssistantFormData } from '../shop-settings.types';

import type { AssistantSettings } from '@/types/entities';

interface DeepSeekKeyFieldProps {
  settings: AssistantSettings;
  formData: AssistantFormData;
  isSaving: boolean;
  onFormChange: (formData: AssistantFormData) => void;
}

/** DeepSeek's own key, and where it processes what it gets. */
export function DeepSeekKeyField({
  settings,
  formData,
  isSaving,
  onFormChange,
}: DeepSeekKeyFieldProps) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="assistant-deepseek-key">Clave de DeepSeek</FieldLabel>
        <Input
          id="assistant-deepseek-key"
          type="password"
          autoComplete="off"
          value={formData.deepseekKey}
          placeholder={
            settings.deepseek.isConfigured
              ? `Termina en ${settings.deepseek.keyHint ?? '…'}; dejala vacía para mantenerla`
              : 'sk-…'
          }
          disabled={isSaving}
          onChange={(event) => {
            onFormChange({ ...formData, deepseekKey: event.target.value });
          }}
        />
        <FieldDescription>
          La sacás de platform.deepseek.com, en API keys, con saldo cargado. Se guarda cifrada.
        </FieldDescription>
      </Field>
      <Alert>
        <TriangleAlertIcon />
        <AlertDescription>
          <span>
            DeepSeek procesa en servidores de China todo lo que le llega: lo que se escribe o se
            dicta, las fotos y los datos del vehículo y de su dueño.
          </span>
        </AlertDescription>
      </Alert>
    </FieldGroup>
  );
}
