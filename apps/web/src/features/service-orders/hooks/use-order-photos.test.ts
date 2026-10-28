// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useOrderPhotos } from './use-order-photos';

import { inAct, renderHook } from '@/test-utils/render-hook';

const { toast, serviceOrders } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  serviceOrders: { listPhotos: vi.fn(), uploadPhoto: vi.fn(), removePhoto: vi.fn() },
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('@/hooks/use-domain-services', () => ({ useDomainServices: () => ({ serviceOrders }) }));
vi.mock('@/shared/image', () => ({
  preparePhoto: (file: File) => Promise.resolve({ photo: file, thumbnail: null }),
}));

const file = (name: string) => new File(['x'], name, { type: 'image/jpeg' });
const stored = (id: string) => ({ id, zone: null, slot: null });

beforeEach(() => {
  vi.clearAllMocks();
  serviceOrders.listPhotos.mockResolvedValue([]);
  serviceOrders.uploadPhoto.mockImplementation((_id: string, prepared: { photo: File }) =>
    Promise.resolve(stored(prepared.photo.name))
  );
});

describe('useOrderPhotos.uploadTagged', () => {
  it('sends each photo with the zone it was tagged with and adds them to the gallery', async () => {
    const hook = await renderHook(useOrderPhotos, 'order-1');
    const door = file('door.jpg');
    const hood = file('hood.jpg');
    const plain = file('plain.jpg');

    await inAct(() =>
      hook.result.uploadTagged([
        { file: door, zone: 'front_right_door' },
        { file: hood, zone: 'hood' },
        { file: plain, zone: null },
      ])
    );

    const calls = serviceOrders.uploadPhoto.mock.calls as [string, { photo: File }, object][];
    expect(calls.map(([id, prepared, options]) => [id, prepared.photo.name, options])).toEqual([
      ['order-1', 'door.jpg', { zone: 'front_right_door' }],
      ['order-1', 'hood.jpg', { zone: 'hood' }],
      ['order-1', 'plain.jpg', {}],
    ]);
    expect(hook.result.photos.map((photo) => photo.id)).toEqual([
      'door.jpg',
      'hood.jpg',
      'plain.jpg',
    ]);
    expect(hook.result.pendingUploads).toBe(0);
    expect(toast.success).toHaveBeenCalledWith('3 fotos agregadas.');
  });

  it('keeps uploading after one fails and tells how many went up', async () => {
    serviceOrders.uploadPhoto.mockImplementation((_id: string, prepared: { photo: File }) =>
      prepared.photo.name === 'bad.jpg'
        ? Promise.reject(new Error('boom'))
        : Promise.resolve(stored(prepared.photo.name))
    );
    const hook = await renderHook(useOrderPhotos, 'order-1');

    await inAct(() =>
      hook.result.uploadTagged([
        { file: file('bad.jpg'), zone: 'roof' },
        { file: file('ok.jpg'), zone: 'roof' },
      ])
    );

    expect(hook.result.photos.map((photo) => photo.id)).toEqual(['ok.jpg']);
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith('Foto agregada.');
    expect(hook.result.pendingUploads).toBe(0);
  });

  it('keeps sending a guided shot into its slot, with no zone', async () => {
    const hook = await renderHook(useOrderPhotos, 'order-1');

    await inAct(() => hook.result.upload([file('front.jpg')], 'front'));

    expect(serviceOrders.uploadPhoto).toHaveBeenCalledTimes(1);
    expect(serviceOrders.uploadPhoto.mock.calls[0]?.[2]).toEqual({ slot: 'front' });
  });
});
