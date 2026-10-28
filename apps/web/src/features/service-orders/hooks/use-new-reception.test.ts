// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useNewReception } from './use-new-reception';

import { inAct, renderHook } from '@/test-utils/render-hook';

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
