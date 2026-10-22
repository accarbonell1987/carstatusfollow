import { describe, expect, it } from 'vitest';

import { createInMemoryServices } from '../test-support/create-in-memory-services.js';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('IntakeDraftService.purgeExpiredAudio', () => {
  it('removes voice notes past the retention and keeps the newer ones and the transcripts', async () => {
    const { intakeDraftService, repositories } = createInMemoryServices({});
    const { intakeDraftRepository, photoStorage } = repositories;
    const create = async (key: string, daysAgo: number) => {
      const draft = await intakeDraftRepository.create('shop-1', {
        createdById: 'user-1',
        text: '',
        transcript: 'Service',
        photoCount: 0,
        proposal: {} as never,
        model: 'fake-model',
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
      });
      const stored = intakeDraftRepository.drafts.find((row) => row.id === draft.id);
      if (stored) {
        stored.createdAt = new Date(Date.now() - daysAgo * DAY_MS);
      }
      await photoStorage.put(key, new Uint8Array([1]), 'audio/webm');
      await intakeDraftRepository.attachAudio('shop-1', draft.id, {
        key,
        contentType: 'audio/webm',
      });
      return draft.id;
    };
    const oldId = await create('shops/shop-1/intakes/old/audio.webm', 91);
    await create('shops/shop-1/intakes/new/audio.webm', 10);

    const purged = await intakeDraftService.purgeExpiredAudio(90);

    expect(purged).toBe(1);
    expect([...photoStorage.files.keys()]).toEqual(['shops/shop-1/intakes/new/audio.webm']);
    const old = intakeDraftRepository.drafts.find((row) => row.id === oldId);
    expect(old?.audio).toBeNull();
    expect(old?.transcript).toBe('Service');
  });
});
