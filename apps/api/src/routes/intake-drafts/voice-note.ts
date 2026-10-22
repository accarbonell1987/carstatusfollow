import { audioTypeOf, MAX_INTAKE_AUDIO_BYTES } from '../../domain/transcription.js';
import { AudioTypeNotAllowedError, ValidationError } from '../../errors.js';
import type { IntakeVoiceNote } from '../../services/intake-draft.service.js';

/** A recorded file as the services take it: bytes and a base audio type. */
export async function toVoiceNote(file: File): Promise<IntakeVoiceNote> {
  const contentType = audioTypeOf(file.type);
  if (contentType === null) {
    throw new AudioTypeNotAllowedError(file.type || 'a file without type');
  }
  if (file.size === 0) {
    throw new ValidationError('The voice note is empty');
  }
  if (file.size > MAX_INTAKE_AUDIO_BYTES) {
    throw new ValidationError('The voice note is too long');
  }
  return { data: new Uint8Array(await file.arrayBuffer()), contentType };
}
