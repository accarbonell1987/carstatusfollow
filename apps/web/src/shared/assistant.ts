import type { InferableField, IntakeProposal } from '@/types/entities';

/** As the API takes them: more photos or text than this is refused. */
export const MAX_INTAKE_PHOTOS = 10;
export const MAX_INTAKE_TEXT_LENGTH = 4000;
/** Voice notes stop recording here; a reception rarely takes two minutes. */
export const MAX_VOICE_NOTE_SECONDS = 180;

/** The views the API knows how to read a dictation for (its DICTATION_PROFILE_IDS). */
export type DictationProfileId = 'intake' | 'diagnosis';

/** Adds a dictated phrase after what is already written, within what the API takes. */
export function appendDictation(text: string, phrase: string): string {
  const said = phrase.trim();
  if (said === '') {
    return text;
  }
  const written = text.trimEnd();
  return `${written}${written === '' ? '' : ' '}${said}`.slice(0, MAX_INTAKE_TEXT_LENGTH);
}

/** A microphone that dictates into a text, as `useDictation` hands it to a screen. */
export interface DictationControls {
  isSupported: boolean;
  isListening: boolean;
  /** The recording went to the shop's provider and its text has not come back yet. */
  isTranscribing: boolean;
  /** What it heard of the phrase still being said, shown after the text until it is final. */
  interim: string;
  start: () => void;
  stop: () => void;
}

/** How often a live dictation sends what it heard so far, to show it while the person talks. */
export const LIVE_DICTATION_PREVIEW_MS = 2500;

/**
 * When a live dictation closes the piece being said and appends its final text: at the
 * first pause after a few seconds, or at a hard limit so a long monologue still advances.
 * Short pieces would cut words; long ones cost more, since every preview sends it again.
 */
export function shouldCloseLiveSegment(spokenMs: number, silentMs: number): boolean {
  return spokenMs >= 30_000 || (spokenMs >= 6_000 && silentMs >= 700);
}

/** The transcription providers, in the order the owner picks from. */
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
