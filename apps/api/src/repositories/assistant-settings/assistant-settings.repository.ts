import type { StoredAssistantSettings } from '../../domain/assistant.js';

/** One row per shop, created on its first save. */
export interface AssistantSettingsRepository {
  find(shopId: string): Promise<StoredAssistantSettings | null>;
  /** Creates the row or replaces it whole. */
  save(
    shopId: string,
    settings: Omit<StoredAssistantSettings, 'updatedAt'>
  ): Promise<StoredAssistantSettings>;
}
