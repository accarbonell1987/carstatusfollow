import { Alert, AlertDescription, AlertTitle, Button } from '@core/ui';
import { SparklesIcon } from 'lucide-react';

import { describeInferredFields, describeVehicleHint } from '@/shared';
import { DictatedTextarea } from '@/shared/components';
import type { IntakeProposal } from '@/types/entities';

/** Mirrors MAX_ANSWER_LENGTH in the API (intake answers). */
const MAX_ANSWER_LENGTH = 1000;

interface ReceptionAssistantNotesProps {
  proposal: IntakeProposal;
  /** The vehicle was picked on screen, so a hint about another one is noise. */
  hasVehicle: boolean;
  /** What the person answered to each question, by question. */
  answers: Record<string, string>;
  isDrafting: boolean;
  onAnswerChange: (question: string, answer: string) => void;
  /** Sends the answers so the assistant fills what is still empty. */
  onComplete: () => void;
}

/**
 * What the assistant guessed, the vehicle it could not find and what it would ask first. Each
 * question has a box to answer, typed or dictated, and "Completar con las respuestas" sends them.
 */
export function ReceptionAssistantNotes({
  proposal,
  hasVehicle,
  answers,
  isDrafting,
  onAnswerChange,
  onComplete,
}: ReceptionAssistantNotesProps) {
  const guessed = describeInferredFields(proposal.inferredFields);
  const hasAnswer = Object.values(answers).some((answer) => answer.trim() !== '');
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
              <ul className="flex flex-col gap-3 pt-1">
                {proposal.questions.map((question, index) => (
                  <li key={question} className="flex flex-col gap-1">
                    <label htmlFor={`reception-answer-${String(index)}`} className="font-medium">
                      {question}
                    </label>
                    <DictatedTextarea
                      id={`reception-answer-${String(index)}`}
                      aria-label={`Tu respuesta a: ${question}`}
                      rows={1}
                      profile="intake"
                      placeholder="Escribí o dictá la respuesta"
                      maxLength={MAX_ANSWER_LENGTH}
                      disabled={isDrafting}
                      value={answers[question] ?? ''}
                      onChange={(answer) => {
                        onAnswerChange(question, answer);
                      }}
                    />
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                size="sm"
                className="mt-3"
                disabled={isDrafting || !hasAnswer}
                onClick={onComplete}
              >
                {isDrafting ? 'Completando…' : 'Completar con las respuestas'}
              </Button>
            </div>
          ) : null}
        </div>
      </AlertDescription>
    </Alert>
  );
}
