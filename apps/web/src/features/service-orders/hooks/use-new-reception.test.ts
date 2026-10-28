// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useNewReception } from './use-new-reception';

import { inAct, renderHook } from '@/test-utils/render-hook';
import type { IntakeDraft } from '@/types/entities';

const { assistant, toast } = vi.hoisted(() => ({
  assistant: { getSettings: vi.fn(), createDraft: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/hooks/use-domain-services', () => ({
  useDomainServices: () => ({
    assistant,
    serviceOrders: {},
    vehicles: {},
    customers: {},
    customerNotices: {
      getSettings: () => Promise.resolve({ isOnByDefault: true }),
    },
  }),
}));
vi.mock('@/hooks/use-plan', () => ({ usePlan: () => ({ hasRepairs: false }) }));
vi.mock('@/hooks/use-vehicle-covers', () => ({ useVehicleCovers: () => ({}) }));
vi.mock('@/hooks/use-voice-recorder', () => ({
  useVoiceRecorder: () => ({ state: 'idle', recording: null }),
}));

const draft = (id: string, complaint: string): IntakeDraft =>
  ({
    id,
    proposal: {
      vehicle: null,
      vehicleHint: null,
      odometer: null,
      complaint,
      notes: null,
      intake: {
        fuelLevel: null,
        priorDamage: null,
        belongings: null,
        warningLights: [],
        observations: null,
      },
      items: [],
      repairTemplate: null,
      questions: ['¿Desde cuándo suena?', '¿Cuántos km tiene?'],
      inferredFields: [],
    },
  }) as unknown as IntakeDraft;

beforeEach(() => {
  vi.clearAllMocks();
  assistant.getSettings.mockResolvedValue({
    reception: { isConfigured: true },
    transcription: { isConfigured: false },
  });
});

describe('useNewReception: completeWithAnswers', () => {
  it('sends the same story plus only the answered questions, trimmed', async () => {
    assistant.createDraft
      .mockResolvedValueOnce(draft('d-1', 'Ruido al frenar'))
      .mockResolvedValueOnce(draft('d-2', 'Ruido al frenar'));
    const view = await renderHook(useNewReception, undefined);
    await inAct(() => {
      view.result.setStory('Ruido al frenar');
    });
    await inAct(() => view.result.completeWithAssistant());

    await inAct(() => {
      view.result.setAnswer('¿Desde cuándo suena?', '  Hace una semana ');
      view.result.setAnswer('¿Cuántos km tiene?', '   ');
    });
    await inAct(() => view.result.completeWithAnswers());

    expect(assistant.createDraft).toHaveBeenLastCalledWith(
      expect.objectContaining({
        text: 'Ruido al frenar',
        formState: { complaint: 'Ruido al frenar' },
        answers: [{ question: '¿Desde cuándo suena?', answer: 'Hace una semana' }],
      })
    );
    expect(view.result.form.draft?.id).toBe('d-2');
    await view.unmount();
  });

  it('starts with no answers when a new draft arrives, and the first draft sends none', async () => {
    assistant.createDraft.mockResolvedValue(draft('d-1', 'Ruido'));
    const view = await renderHook(useNewReception, undefined);
    await inAct(() => {
      view.result.setStory('Ruido');
    });
    await inAct(() => view.result.completeWithAssistant());
    expect(assistant.createDraft.mock.calls[0]?.[0]).not.toHaveProperty('answers');

    await inAct(() => {
      view.result.setAnswer('¿Desde cuándo suena?', 'Una semana');
    });
    await inAct(() => view.result.completeWithAnswers());

    expect(view.result.answers).toEqual({});
    await view.unmount();
  });
});
