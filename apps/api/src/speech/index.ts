import { OpenAiSpeechSynthesizer } from './openai-speech-synthesizer.js';
import type { SpeechSynthesizers } from './speech-synthesizer.js';

export type {
  SpeechAudio,
  SpeechRequest,
  SpeechSynthesizer,
  SpeechSynthesizers,
} from './speech-synthesizer.js';
export { FakeSpeechSynthesizer } from './fake-speech-synthesizer.js';
export { OpenAiSpeechSynthesizer } from './openai-speech-synthesizer.js';

/** The providers the API calls, each with its own adapter. */
export function createSpeechSynthesizers(): SpeechSynthesizers {
  return { openai: new OpenAiSpeechSynthesizer() };
}
