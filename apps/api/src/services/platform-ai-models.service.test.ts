import { describe, expect, it } from 'vitest';

import { createPlatformAi } from '../lib/platform-ai.js';
import { PlatformAiModelInMemoryRepository } from '../repositories/platform-ai-models/index.js';

import { PlatformAiModelService } from './platform-ai-models.service.js';

const setUp = (env: Parameters<typeof createPlatformAi>[0]) => {
  const repository = new PlatformAiModelInMemoryRepository();
  let now = 0;
  const service = new PlatformAiModelService(repository, createPlatformAi(env), () => now);
  return {
    repository,
    service,
    advance: (ms: number) => {
      now += ms;
    },
  };
};

describe('PlatformAiModelService', () => {
  it("runs the server's models until the backoffice picks others", async () => {
    const { service } = setUp({
      ANTHROPIC_API_KEY: 'sk-ant',
      OPENAI_API_KEY: 'sk-openai',
      AI_SUMMARY_MODEL: 'gpt-5.6-luna',
    });

    expect(await service.current()).toMatchObject({
      reception: { id: 'claude-opus-5-5', provider: 'claude' },
      summary: { id: 'gpt-5.6-luna', provider: 'openai' },
    });

    const overview = await service.choose({ reception: 'gpt-5.6-terra', summary: null });

    expect(overview.tasks.reception).toMatchObject({
      model: 'gpt-5.6-terra',
      chosen: 'gpt-5.6-terra',
      serverDefault: 'claude-opus-5-5',
      isAvailable: true,
    });
    expect(overview.tasks.summary).toMatchObject({ model: 'gpt-5.6-luna', chosen: null });
    expect((await service.current()).reception.id).toBe('gpt-5.6-terra');
  });

  it('refuses a model the evals did not clear, or one the platform has no key for', async () => {
    const { service } = setUp({ ANTHROPIC_API_KEY: 'sk-ant' });

    await expect(service.choose({ reception: 'gpt-4', summary: null })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(
      service.choose({ reception: null, summary: 'deepseek-flash' })
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('reads the pick again after a minute, so another instance sees a change', async () => {
    const { service, repository, advance } = setUp({
      ANTHROPIC_API_KEY: 'sk-ant',
      OPENAI_API_KEY: 'sk-openai',
    });
    await service.current();
    repository.choice = { reception: null, summary: 'gpt-5.6-luna' };

    expect((await service.current()).summary.id).toBe('claude-opus-5-5');
    advance(60_000);
    expect((await service.current()).summary.id).toBe('gpt-5.6-luna');
  });
});
