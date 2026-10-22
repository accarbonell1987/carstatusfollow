import type { StoredAssistantSettings } from '../../domain/assistant.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type { AssistantSettingsRepository } from './assistant-settings.repository.js';

const select = {
  encryptedApiKey: true,
  apiKeyHint: true,
  instructions: true,
  vocabulary: true,
  updatedAt: true,
} as const;

export class AssistantSettingsPrismaRepository implements AssistantSettingsRepository {
  constructor(private readonly database: PrismaClient) {}

  find(shopId: string): Promise<StoredAssistantSettings | null> {
    return this.database.shopAiSettings.findUnique({ where: { shopId }, select });
  }

  save(
    shopId: string,
    settings: Omit<StoredAssistantSettings, 'updatedAt'>
  ): Promise<StoredAssistantSettings> {
    return this.database.shopAiSettings.upsert({
      where: { shopId },
      create: { ...settings, shopId },
      update: settings,
      select,
    });
  }
}
