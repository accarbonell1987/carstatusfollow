'use client';

import { Alert, AlertDescription, AlertTitle } from '@core/ui';
import { SparklesIcon } from 'lucide-react';

import type { OrderDraft } from '../service-orders.types';

import { describeInferredFields, describeVehicleHint } from '@/shared';
import { ProposalItems } from '@/shared/components';

interface OrderDraftReviewProps {
  draft: OrderDraft;
  currency: string;
  isDisabled: boolean;
  onChange: (draft: OrderDraft) => void;
}

/**
 * What the assistant prepared beyond the form fields: what it guessed, what it would ask, the
 * vehicle it could not find, and the jobs and parts to add when the order opens.
 */
export function OrderDraftReview({ draft, currency, isDisabled, onChange }: OrderDraftReviewProps) {
  const { proposal } = draft;
  const guessed = describeInferredFields(proposal.inferredFields);
  const hint = proposal.vehicle ? null : describeVehicleHint(proposal.vehicleHint);

  return (
    <div className="flex flex-col gap-4">
      <Alert>
        <SparklesIcon />
        <AlertTitle>Lo armó el asistente: revisalo antes de abrir</AlertTitle>
        <AlertDescription>
          <div className="flex flex-col gap-2">
            {guessed ? <p>Sacó de las fotos o del historial: {guessed}.</p> : null}
            {hint ? (
              <p>
                No encontró el vehículo en el taller ({hint}). Elegilo abajo o cargalo primero en
                Vehículos.
              </p>
            ) : null}
            {proposal.repairTemplate ? (
              <p>
                Parece una reparación larga: la plantilla «{proposal.repairTemplate.name}» podría
                servir, desde Reparaciones.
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
            {draft.photos.length > 0 ? (
              <p>
                {draft.photos.length === 1
                  ? 'La foto queda en la orden.'
                  : `Las ${String(draft.photos.length)} fotos quedan en la orden.`}
              </p>
            ) : null}
          </div>
        </AlertDescription>
      </Alert>
      {proposal.items.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Trabajos y repuestos a sumar</p>
          <ProposalItems
            items={proposal.items}
            currency={currency}
            selected={draft.selectedItems}
            isDisabled={isDisabled}
            onToggle={(index, isSelected) => {
              onChange({
                ...draft,
                selectedItems: isSelected
                  ? [...draft.selectedItems, index].sort((a, b) => a - b)
                  : draft.selectedItems.filter((each) => each !== index),
              });
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
