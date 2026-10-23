import { Alert, AlertDescription, AlertTitle } from '@core/ui';
import { SparklesIcon } from 'lucide-react';

import { describeInferredFields, describeVehicleHint } from '@/shared';
import type { IntakeProposal } from '@/types/entities';

interface ReceptionAssistantNotesProps {
  proposal: IntakeProposal;
  /** The vehicle was picked on screen, so a hint about another one is noise. */
  hasVehicle: boolean;
}

/** What the assistant guessed, the vehicle it could not find and what it would ask first. */
export function ReceptionAssistantNotes({ proposal, hasVehicle }: ReceptionAssistantNotesProps) {
  const guessed = describeInferredFields(proposal.inferredFields);
  const hint = hasVehicle ? null : describeVehicleHint(proposal.vehicleHint);

  return (
    <Alert>
      <SparklesIcon />
      <AlertTitle>Lo llenó la IA: revisalo antes de abrir</AlertTitle>
      <AlertDescription>
        <div className="flex flex-col gap-2">
          {guessed ? <p>Sacó de las fotos o del historial: {guessed}.</p> : null}
          {hint ? (
            <p>
              No encontró el vehículo en el taller ({hint}). Elegilo a la derecha o cargalo con
              Vehículo nuevo.
            </p>
          ) : null}
          {proposal.questions.length > 0 ? (
            <div>
              <p>Antes de abrir, conviene preguntar:</p>
              <ul className="list-disc pl-5">
                {proposal.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </AlertDescription>
    </Alert>
  );
}
