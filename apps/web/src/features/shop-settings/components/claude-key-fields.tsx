import { Button, Field, FieldDescription, FieldGroup, FieldLabel, Input } from '@core/ui';
import { Trash2Icon } from 'lucide-react';

import type { AssistantFormData } from '../shop-settings.types';

import type { AssistantSettings } from '@/types/entities';

interface ClaudeKeyFieldsProps {
  settings: AssistantSettings;
  formData: AssistantFormData;
  isSaving: boolean;
  onFormChange: (formData: AssistantFormData) => void;
  onRemoveKey: () => void;
}

/** The shop's Claude key: loaded once, never shown again, and removable. */
export function ClaudeKeyFields({
  settings,
  formData,
  isSaving,
  onFormChange,
  onRemoveKey,
}: ClaudeKeyFieldsProps) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="assistant-key">Clave de Claude</FieldLabel>
        <Input
          id="assistant-key"
          type="password"
          autoComplete="off"
          value={formData.apiKey}
          placeholder={
            settings.isConfigured
              ? `Termina en ${settings.keyHint ?? '…'}; dejala vacía para mantenerla`
              : 'sk-ant-…'
          }
          disabled={isSaving}
          onChange={(event) => {
            onFormChange({ ...formData, apiKey: event.target.value });
          }}
        />
        <FieldDescription>
          La sacás de console.anthropic.com, en API Keys. Se guarda cifrada y nadie la puede volver
          a ver. El uso lo paga el taller en su cuenta de Anthropic.
        </FieldDescription>
      </Field>
      {settings.isConfigured ? (
        <div>
          <Button variant="outline" onClick={onRemoveKey} disabled={isSaving}>
            <Trash2Icon />
            Quitar clave
          </Button>
        </div>
      ) : null}
    </FieldGroup>
  );
}
