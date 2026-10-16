'use client';

import {
  Field,
  FieldLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@core/ui';
import { useState } from 'react';

import type { RepairTemplate } from '../repair-jobs.types';

interface TemplatePickerProps {
  templates: RepairTemplate[];
  onPick: (template: RepairTemplate) => void;
}

/**
 * Picks the template a new repair starts from. It remembers the pick only to show it: the form
 * already holds the copied stages, so it lives inside the dialog and resets when it closes.
 */
export function TemplatePicker({ templates, onPick }: TemplatePickerProps) {
  const [pickedId, setPickedId] = useState('');

  return (
    <Field>
      <FieldLabel htmlFor="repair-template">Empezar desde una plantilla</FieldLabel>
      <Select
        value={pickedId}
        onValueChange={(id) => {
          const template = templates.find((candidate) => candidate.id === id);
          if (template) {
            setPickedId(id);
            onPick(template);
          }
        }}
      >
        <SelectTrigger id="repair-template">
          <SelectValue placeholder="Elegí una plantilla" />
        </SelectTrigger>
        <SelectContent>
          {templates.map((template) => (
            <SelectItem key={template.id} value={template.id}>
              {template.name} · {template.stages.length}{' '}
              {template.stages.length === 1 ? 'etapa' : 'etapas'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
