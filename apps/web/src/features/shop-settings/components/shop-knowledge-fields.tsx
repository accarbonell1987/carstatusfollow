import { Field, FieldDescription, FieldGroup, FieldLabel } from '@core/ui';

import type { AssistantFormData } from '../shop-settings.types';

import { DictatedTextarea } from '@/shared/components';

interface ShopKnowledgeFieldsProps {
  formData: AssistantFormData;
  isSaving: boolean;
  onFormChange: (formData: AssistantFormData) => void;
}

/** What the owner tells every AI about how the shop works, and the shop's own words. */
export function ShopKnowledgeFields({
  formData,
  isSaving,
  onFormChange,
}: ShopKnowledgeFieldsProps) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="assistant-instructions">Instrucciones del taller</FieldLabel>
        <DictatedTextarea
          id="assistant-instructions"
          rows={5}
          value={formData.instructions}
          placeholder="Ej.: Si piden service, sumá revisión de frenos. A los clientes de flota no les cobramos diagnóstico."
          disabled={isSaving}
          onChange={(instructions) => {
            onFormChange({ ...formData, instructions });
          }}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="assistant-vocabulary">Palabras del taller</FieldLabel>
        <DictatedTextarea
          id="assistant-vocabulary"
          rows={4}
          value={formData.vocabulary}
          placeholder="Ej.: chapería = carrocería; tren delantero = suspensión delantera"
          disabled={isSaving}
          onChange={(vocabulary) => {
            onFormChange({ ...formData, vocabulary });
          }}
        />
        <FieldDescription>
          Los servicios, repuestos y plantillas del taller los conoce solo. Estas palabras las usa
          la IA para entender y el dictado para escribirlas bien.
        </FieldDescription>
      </Field>
    </FieldGroup>
  );
}
