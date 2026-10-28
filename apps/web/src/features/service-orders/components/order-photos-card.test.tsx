// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OrderPhotosCard } from './order-photos-card';

import { button, click, field, renderComponent } from '@/test-utils/render-component';
import { inAct } from '@/test-utils/render-hook';
import type { Photo } from '@/types/entities';

const photo = (id: string, overrides: Partial<Photo> = {}): Photo => ({
  id,
  contentType: 'image/jpeg',
  sizeBytes: 1,
  caption: null,
  isCover: false,
  slot: null,
  zone: null,
  url: `https://files/${id}`,
  thumbnailUrl: null,
  createdAt: '2026-10-22T10:00:00.000Z',
  ...overrides,
});

const files = ['a', 'b', 'c'].map((name) => new File(['x'], `${name}.jpg`, { type: 'image/jpeg' }));

/** Picks files the way the browser tells the hidden input. */
const pick = (label: string, picked: File[]) =>
  inAct(() => {
    const input = field(label) as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: picked, configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });

function setup(props: Partial<Parameters<typeof OrderPhotosCard>[0]> = {}) {
  const handlers = { onAddToSlot: vi.fn(), onAddMany: vi.fn(), onOpen: vi.fn() };
  const render = () =>
    renderComponent(
      <OrderPhotosCard
        photos={[]}
        loadError={null}
        pendingUploads={0}
        vehicleType="car"
        {...handlers}
        {...props}
      />
    );
  return { handlers, render };
}

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
beforeEach(() => {
  let counter = 0;
  URL.createObjectURL = () => `blob:preview-${String((counter += 1))}`;
  URL.revokeObjectURL = vi.fn();
});
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});

describe('OrderPhotosCard: Subir varias', () => {
  it('opens the zone sheet instead of uploading, and sends each file with its zone', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await pick('Subir varias', files);
    expect(handlers.onAddMany).not.toHaveBeenCalled();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();

    await click(button('Foto 1'));
    await click(button('Foto 2'));
    await click(button('Puerta delantera derecha'));
    await click(button('Foto 3'));
    await click(button('Capot'));
    await click(button('Subir'));

    expect(handlers.onAddMany).toHaveBeenCalledWith([
      { file: files[0], zone: 'front_right_door' },
      { file: files[1], zone: 'front_right_door' },
      { file: files[2], zone: 'hood' },
    ]);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('uploads all with no zone in one tap when the person skips the tags', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await pick('Subir varias', files);
    await click(button('Subir'));

    expect(handlers.onAddMany).toHaveBeenCalledWith(files.map((file) => ({ file, zone: null })));
  });

  it('uploads nothing when the person cancels', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await pick('Subir varias', files);
    await click(button('Cancelar'));

    expect(handlers.onAddMany).not.toHaveBeenCalled();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('keeps a guided slot going straight up, with no sheet', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    const shot = new File(['x'], 'front.jpg', { type: 'image/jpeg' });
    await pick('Foto: Frente', [shot]);

    expect(handlers.onAddToSlot).toHaveBeenCalledWith('front', [shot]);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});

describe('OrderPhotosCard: zone labels', () => {
  it('shows the zone under each photo of "Otras fotos"', async () => {
    mounted = await setup({
      photos: [
        photo('p1', { zone: 'front_right_door' }),
        photo('p2', { zone: 'hood' }),
        photo('p3'),
      ],
    }).render();

    const labels = [...document.querySelectorAll('[data-slot="photo-zone"]')].map(
      (label) => label.textContent
    );
    expect(labels).toEqual(['Puerta delantera derecha', 'Capot']);
  });

  it('adds the zone to the slot label of a guided shot that has one', async () => {
    mounted = await setup({ photos: [photo('p1', { slot: 'front', zone: 'hood' })] }).render();

    expect(document.body.textContent).toContain('Frente · Capot');
  });
});
