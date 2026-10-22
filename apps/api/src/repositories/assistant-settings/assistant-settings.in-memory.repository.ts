import type { StoredAssistantSettings } from '../../domain/assistant.js';

import type { AssistantSettingsRepository } from './assistant-settings.repository.js';

/** In-memory implementation for tests. */
export class AssistantSettingsInMemoryRepository implements AssistantSettingsRepository {
  readonly settings = new Map<string, StoredAssistantSettings>();

  find(shopId: string): Promise<StoredAssistantSettings | null> {
    return Promise.resolve(this.settings.get(shopId) ?? null);
  }

  save(
    shopId: string,
    settings: Omit<StoredAssistantSettings, 'updatedAt'>
  ): Promise<StoredAssistantSettings> {
    const stored = { ...settings, updatedAt: new Date() };
    this.settings.set(shopId, stored);
    return Promise.resolve(stored);
  }
}
