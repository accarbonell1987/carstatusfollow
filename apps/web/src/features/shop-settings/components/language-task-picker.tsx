'use client';

import {
  Field,
  FieldDescription,
  FieldLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@core/ui';

import { languageProviderOptions } from '../shop-settings.constants';

import { AssistantUses } from './assistant-uses';
import { ChoiceGroup } from './choice-group';

import type { LanguageProvider } from '@/types/entities';

interface LanguageTaskPickerProps {
  id: string;
  title: string;
  uses: readonly string[];
  provider: LanguageProvider;
  /** Blank uses the provider's default. */
  model: string;
  /** What the key line says: where the key comes from, or what is missing. */
  keyStatus: string;
  isDisabled: boolean;
  onChange: (provider: LanguageProvider, model: string) => void;
}

/** One of the assistant's text tasks: which provider does it, and with which of its models. */
export function LanguageTaskPicker({
  id,
  title,
  uses,
  provider,
  model,
  keyStatus,
  isDisabled,
  onChange,
}: LanguageTaskPickerProps) {
  const models = languageProviderOptions.find((option) => option.value === provider)?.models ?? [];
  const defaultModel = models[0]?.id ?? '';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <AssistantUses uses={uses} />
      </div>
      <ChoiceGroup
        id={`${id}-provider`}
        label={title}
        value={provider}
        options={languageProviderOptions}
        isDisabled={isDisabled}
        onChange={(next) => {
          // Each provider has its own models: the new one starts on its default.
          onChange(next, '');
        }}
      />
      <Field className="md:w-72">
        <FieldLabel htmlFor={`${id}-model`}>Modelo</FieldLabel>
        <Select
          value={model || defaultModel}
          disabled={isDisabled || models.length < 2}
          onValueChange={(next) => {
            onChange(provider, next === defaultModel ? '' : next);
          }}
        >
          <SelectTrigger id={`${id}-model`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {models.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.id === defaultModel ? `${option.id} · recomendado` : option.id}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>{keyStatus}</FieldDescription>
      </Field>
    </div>
  );
}
