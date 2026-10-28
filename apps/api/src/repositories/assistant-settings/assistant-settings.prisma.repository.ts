import type { StoredAssistantSettings } from '../../domain/assistant.js';
import { isLanguageProvider } from '../../domain/language-model.js';
import { isSpeechProvider } from '../../domain/speech.js';
import { isTranscriptionProvider } from '../../domain/transcription.js';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

import type { AssistantSettingsRepository } from './assistant-settings.repository.js';

const select = {
  encryptedApiKey: true,
  apiKeyHint: true,
  instructions: true,
  vocabulary: true,
  transcriptionProvider: true,
  encryptedTranscriptionKey: true,
  transcriptionKeyHint: true,
  transcriptionModel: true,
  speechProvider: true,
  encryptedSpeechKey: true,
  speechKeyHint: true,
  speechVoice: true,
  receptionProvider: true,
  receptionModel: true,
  summaryProvider: true,
  summaryModel: true,
  encryptedDeepseekKey: true,
  deepseekKeyHint: true,
  updatedAt: true,
} as const;

type SettingsRow = Prisma.ShopAiSettingsGetPayload<{ select: typeof select }>;

export class AssistantSettingsPrismaRepository implements AssistantSettingsRepository {
  constructor(private readonly database: PrismaClient) {}

  async find(shopId: string): Promise<StoredAssistantSettings | null> {
    const row = await this.database.shopAiSettings.findUnique({ where: { shopId }, select });
    return row ? toSettings(row) : null;
  }

  async save(
    shopId: string,
    settings: Omit<StoredAssistantSettings, 'updatedAt'>
  ): Promise<StoredAssistantSettings> {
    const row = await this.database.shopAiSettings.upsert({
      where: { shopId },
      create: { ...settings, shopId },
      update: settings,
      select,
    });
    return toSettings(row);
  }
}

function toSettings(row: SettingsRow): StoredAssistantSettings {
  return {
    ...row,
    // A provider this version no longer knows falls back to the phone's dictation.
    transcriptionProvider: isTranscriptionProvider(row.transcriptionProvider)
      ? row.transcriptionProvider
      : 'browser',
    speechProvider: isSpeechProvider(row.speechProvider) ? row.speechProvider : 'browser',
    receptionProvider: isLanguageProvider(row.receptionProvider) ? row.receptionProvider : 'claude',
    summaryProvider: isLanguageProvider(row.summaryProvider) ? row.summaryProvider : 'claude',
  };
}
