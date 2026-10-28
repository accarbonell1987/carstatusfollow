import { Button, Field, FieldDescription, FieldGroup, FieldLabel, Spinner } from '@core/ui';
import { PlayIcon } from 'lucide-react';

import { MAX_INTAKE_TEXT_LENGTH } from '@/shared';
import { DictatedTextarea, ProposalItems } from '@/shared/components';
import type { IntakeProposal } from '@/types/entities';

interface TryReceptionFieldsProps {
  /** "Claude", "OpenAI", "DeepSeek": who would answer. */
  providerName: string;
  currency: string;
  sample: string;
  onSampleChange: (sample: string) => void;
  trial: IntakeProposal | null;
  isTrying: boolean;
  onTry: () => void;
}

/** A sample reception the AI completes without opening anything, before using it at the counter. */
export function TryReceptionFields({
  providerName,
  currency,
  sample,
  onSampleChange,
  trial,
  isTrying,
  onTry,
}: TryReceptionFieldsProps) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="assistant-sample">Una recepción de ejemplo</FieldLabel>
        <DictatedTextarea
          id="assistant-sample"
          rows={4}
          maxLength={MAX_INTAKE_TEXT_LENGTH}
          value={sample}
          placeholder="Ej.: Hilux blanca ABC123, pide cambio de aceite y filtro, tiene un raspón en la puerta"
          disabled={isTrying}
          onChange={onSampleChange}
        />
        <FieldDescription>
          {`Te muestra lo que propondría ${providerName}, sin abrir nada. Usa la clave del taller.`}
        </FieldDescription>
      </Field>
      <div>
        <Button variant="outline" onClick={onTry} disabled={isTrying || sample.trim() === ''}>
          {isTrying ? <Spinner /> : <PlayIcon />}
          {isTrying ? 'Probando…' : 'Probar'}
        </Button>
      </div>
      {trial ? <TrialResult trial={trial} currency={currency} /> : null}
    </FieldGroup>
  );
}

function TrialResult({ trial, currency }: { trial: IntakeProposal; currency: string }) {
  return (
    <div className="bg-muted/50 flex flex-col gap-3 rounded-md p-4 text-sm">
      <p>
        <span className="font-medium">Pedido del cliente: </span>
        {trial.complaint ?? 'no lo entendió'}
      </p>
      <ProposalItems items={trial.items} currency={currency} />
      {trial.questions.length > 0 ? (
        <div>
          <p className="font-medium">Preguntaría:</p>
          <ul className="list-disc pl-5">
            {trial.questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
