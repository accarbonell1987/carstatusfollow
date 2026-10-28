import {
  DEFAULT_LANGUAGE_MODEL,
  findLanguageModel,
  type PlatformAi,
  type PlatformLanguageModel,
} from '../domain/platform-ai.js';

/** The server's settings the assistant reads; config.ts validates them. */
export interface PlatformAiEnv {
  ANTHROPIC_API_KEY?: string | undefined;
  OPENAI_API_KEY?: string | undefined;
  DEEPSEEK_API_KEY?: string | undefined;
  DEEPGRAM_API_KEY?: string | undefined;
  AI_RECEPTION_MODEL?: string | undefined;
  AI_SUMMARY_MODEL?: string | undefined;
  AI_TRANSCRIPTION_PROVIDER?: 'openai' | 'deepgram' | undefined;
  AI_TRANSCRIPTION_MODEL?: string | undefined;
}

export function createPlatformAi(env: PlatformAiEnv): PlatformAi {
  const keys: PlatformAi['keys'] = {};
  if (env.ANTHROPIC_API_KEY) keys.claude = env.ANTHROPIC_API_KEY;
  if (env.OPENAI_API_KEY) keys.openai = env.OPENAI_API_KEY;
  if (env.DEEPSEEK_API_KEY) keys.deepseek = env.DEEPSEEK_API_KEY;
  if (env.DEEPGRAM_API_KEY) keys.deepgram = env.DEEPGRAM_API_KEY;
  const transcriber = env.AI_TRANSCRIPTION_PROVIDER ?? (keys.openai ? 'openai' : null);
  return {
    keys,
    reception: modelOf(env.AI_RECEPTION_MODEL),
    summary: modelOf(env.AI_SUMMARY_MODEL),
    transcription: transcriber
      ? { provider: transcriber, model: env.AI_TRANSCRIPTION_MODEL ?? null }
      : null,
  };
}

function modelOf(id: string | undefined): PlatformLanguageModel {
  return (id ? findLanguageModel(id) : null) ?? DEFAULT_LANGUAGE_MODEL;
}

/** One line per task at start, so a deploy shows what the assistant runs on without its keys. */
export function describePlatformAi(platform: PlatformAi): string {
  const status = (provider: keyof PlatformAi['keys']) =>
    platform.keys[provider] ? '' : ' (no key: off)';
  return [
    `reception ${platform.reception.id}${status(platform.reception.provider)}`,
    `summaries ${platform.summary.id}${status(platform.summary.provider)}`,
    platform.transcription
      ? `dictation ${platform.transcription.provider}${status(platform.transcription.provider)}`
      : 'dictation on the phone',
    `voice ${platform.keys.openai ? 'openai' : 'on the phone'}`,
  ].join(', ');
}
