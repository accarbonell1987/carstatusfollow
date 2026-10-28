// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useNewReception } from './use-new-reception';

import { inAct, renderHook } from '@/test-utils/render-hook';
import type { IntakeDraft } from '@/types/entities';

const { toast, services, router } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
  router: { push: vi.fn() },
  services: {
    assistant: { getSettings: vi.fn(), createDraft: vi.fn() },
    customerNotices: { getSettings: vi.fn() },
    serviceOrders: { create: vi.fn(), uploadPhoto: vi.fn(), addItem: vi.fn() },
    vehicles: { getById: vi.fn() },
    customers: { getById: vi.fn() },
  },
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/hooks/use-domain-services', () => ({ useDomainServices: () => services }));
vi.mock('@/hooks/use-plan', () => ({ usePlan: () => ({ hasRepairs: false }) }));
vi.mock('@/hooks/use-vehicle-covers', () => ({ useVehicleCovers: () => ({}) }));
vi.mock('@/shared/image', () => ({
  preparePhoto: (file: File) => Promise.resolve({ photo: file, thumbnail: null }),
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

const file = (name: string) => new File(['x'], name, { type: 'image/jpeg' });

const revokeObjectURL = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  let counter = 0;
  URL.createObjectURL = () => `blob:preview-${String((counter += 1))}`;
  URL.revokeObjectURL = revokeObjectURL;
  services.assistant.getSettings.mockResolvedValue({ reception: { isConfigured: false } });
  services.customerNotices.getSettings.mockResolvedValue({ isOnByDefault: false });
  services.vehicles.getById.mockResolvedValue({ id: 'v1', type: 'car', customerId: 'c1' });
  services.customers.getById.mockResolvedValue({ id: 'c1', name: 'Ana' });
  services.serviceOrders.create.mockResolvedValue({ id: 'order-1' });
  services.serviceOrders.uploadPhoto.mockResolvedValue({ id: 'photo-1' });
});

async function openWithVehicle() {
  const hook = await renderHook(useNewReception, undefined);
  await inAct(() => {
    hook.result.setForm({
      ...hook.result.form,
      vehicle: { id: 'v1', label: 'Fiat Uno' },
      odometerIn: '1000',
      complaint: 'Ruido',
    });
  });
  return hook;
}

describe('useNewReception photos', () => {
  it('holds the picked photos for tagging and adds them to the reception with their zones', async () => {
    const hook = await renderHook(useNewReception, undefined);

    await inAct(() => hook.result.addPhotos([file('a.jpg'), file('b.jpg')]));
    expect(hook.result.stagedPhotos).toHaveLength(2);
    expect(hook.result.photos).toHaveLength(0);

    const [first, second] = hook.result.stagedPhotos;
    await inAct(() => {
      hook.result.confirmStagedPhotos([
        { id: first?.id ?? '', zone: 'hood' },
        { id: second?.id ?? '', zone: null },
      ]);
    });

    expect(hook.result.stagedPhotos).toHaveLength(0);
    expect(hook.result.photos.map((photo) => photo.zone)).toEqual(['hood', null]);
  });

  it('adds nothing when the person cancels the tags and frees the previews', async () => {
    const hook = await renderHook(useNewReception, undefined);

    await inAct(() => hook.result.addPhotos([file('a.jpg')]));
    await inAct(() => {
      hook.result.cancelStagedPhotos();
    });

    expect(hook.result.stagedPhotos).toHaveLength(0);
    expect(hook.result.photos).toHaveLength(0);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview-1');
  });

  it('sends each photo with its zone when the order opens, and none for an untagged one', async () => {
    const hook = await openWithVehicle();
    await inAct(() => hook.result.addPhotos([file('a.jpg'), file('b.jpg')]));
    const [first, second] = hook.result.stagedPhotos;
    await inAct(() => {
      hook.result.confirmStagedPhotos([
        { id: first?.id ?? '', zone: 'front_right_door' },
        { id: second?.id ?? '', zone: null },
      ]);
    });

    await inAct(() => hook.result.submit());

    const calls = services.serviceOrders.uploadPhoto.mock.calls as [
      string,
      { photo: File },
      unknown,
    ][];
    expect(calls.map(([id, prepared, options]) => [id, prepared.photo.name, options])).toEqual([
      ['order-1', 'a.jpg', { zone: 'front_right_door' }],
      ['order-1', 'b.jpg', undefined],
    ]);
  });
});

describe('useNewReception: completeWithAnswers', () => {
  const { assistant } = services;

  beforeEach(() => {
    assistant.getSettings.mockResolvedValue({
      reception: { isConfigured: true },
      transcription: { isConfigured: false },
    });
  });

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
