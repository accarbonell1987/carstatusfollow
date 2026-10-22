import type { InferableField, IntakeProposal } from '@/types/entities';

/** As the API takes them: more photos or text than this is refused. */
export const MAX_INTAKE_PHOTOS = 10;
export const MAX_INTAKE_TEXT_LENGTH = 4000;

/** The fields the assistant guessed, in the words of the open-order form. */
export const inferredFieldLabels: Record<InferableField, string> = {
  vehicle: 'vehículo',
  odometer: 'kilometraje',
  complaint: 'pedido del cliente',
  fuelLevel: 'combustible',
  priorDamage: 'daños previos',
  belongings: 'pertenencias',
  warningLights: 'testigos',
  observations: 'observaciones',
  items: 'trabajos y repuestos',
};

/** "kilometraje y combustible": what to double-check, in one phrase. */
export function describeInferredFields(fields: readonly InferableField[]): string | null {
  const labels = fields.map((field) => inferredFieldLabels[field]);
  if (labels.length === 0) {
    return null;
  }
  return labels.length === 1
    ? (labels[0] ?? null)
    : `${labels.slice(0, -1).join(', ')} y ${labels.at(-1) ?? ''}`;
}

/** What the assistant read about a vehicle the shop does not have yet, in one line. */
export function describeVehicleHint(hint: IntakeProposal['vehicleHint']): string | null {
  if (!hint) {
    return null;
  }
  const name = [hint.make, hint.model, hint.year === null ? null : String(hint.year)]
    .filter(Boolean)
    .join(' ');
  const plate = hint.plate ? `patente ${hint.plate}` : null;
  return [name, plate].filter(Boolean).join(', ') || null;
}
