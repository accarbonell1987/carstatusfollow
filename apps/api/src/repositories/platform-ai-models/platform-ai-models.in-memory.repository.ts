import type {
  PlatformAiModelChoice,
  PlatformAiModelRepository,
} from './platform-ai-models.repository.js';

/** In-memory implementation for tests. */
export class PlatformAiModelInMemoryRepository implements PlatformAiModelRepository {
  choice: PlatformAiModelChoice = { reception: null, summary: null };

  find(): Promise<PlatformAiModelChoice> {
    return Promise.resolve(this.choice);
  }

  save(choice: PlatformAiModelChoice): Promise<PlatformAiModelChoice> {
    this.choice = choice;
    return Promise.resolve(choice);
  }
}
