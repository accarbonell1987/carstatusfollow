// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PhotoZoneSheet } from './photo-zone-sheet';

import { button, click, renderComponent } from '@/test-utils/render-component';

const photos = ['a', 'b', 'c', 'd'].map((id) => ({ id, previewUrl: `blob:${id}` }));

function setup(props: Partial<Parameters<typeof PhotoZoneSheet>[0]> = {}) {
  const handlers = { onConfirm: vi.fn(), onCancel: vi.fn() };
  const render = () =>
    renderComponent(<PhotoZoneSheet photos={photos} vehicleType="car" {...handlers} {...props} />);
  return { handlers, render };
}

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});

const tap = (name: string) => click(button(name));

describe('PhotoZoneSheet', () => {
  it('renders nothing while there are no photos to tag', async () => {
    mounted = await setup({ photos: [] }).render();

    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('uploads right away with no zone when the person skips the tags', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await tap('Subir');

    expect(handlers.onConfirm).toHaveBeenCalledWith(photos.map(({ id }) => ({ id, zone: null })));
  });

  it('gives a zone to every selected photo and shows it under each one', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await tap('Foto 1');
    await tap('Foto 2');
    await tap('Puerta delantera derecha');
    await tap('Foto 3');
    await tap('Capot');
    await tap('Subir');

    expect(handlers.onConfirm).toHaveBeenCalledWith([
      { id: 'a', zone: 'front_right_door' },
      { id: 'b', zone: 'front_right_door' },
      { id: 'c', zone: 'hood' },
      { id: 'd', zone: null },
    ]);
    expect(document.body.textContent).toContain('Puerta delantera derecha (2)');
    expect(document.body.textContent).toContain('Sin zona (1)');
  });

  it('shows the zone label under the thumbnail and marks the selected ones', async () => {
    mounted = await setup().render();

    expect(button('Foto 1')?.getAttribute('aria-pressed')).toBe('false');
    await tap('Foto 1');
    expect(button('Foto 1')?.getAttribute('aria-pressed')).toBe('true');
    await tap('Capot');

    const first = document.querySelector('[data-photo="a"]');
    expect(first?.textContent).toContain('Capot');
    expect(button('Foto 1: Capot')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('clears the zone of the selected photos with "Sin zona"', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await tap('Foto 1');
    await tap('Foto 2');
    await tap('Capot');
    await tap('Foto 2: Capot');
    await tap('Sin zona');
    await tap('Subir');

    expect(handlers.onConfirm).toHaveBeenCalledWith([
      { id: 'a', zone: 'hood' },
      { id: 'b', zone: null },
      { id: 'c', zone: null },
      { id: 'd', zone: null },
    ]);
  });

  it('does not tag anything while no photo is selected', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    expect((button('Capot') as HTMLButtonElement).disabled).toBe(true);
    await tap('Subir');

    expect(handlers.onConfirm).toHaveBeenCalledWith(photos.map(({ id }) => ({ id, zone: null })));
  });

  it('selects all with "Elegir todas" to tag them in one tap', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await tap('Elegir todas');
    await tap('Baúl');
    await tap('Subir');

    expect(handlers.onConfirm).toHaveBeenCalledWith(
      photos.map(({ id }) => ({ id, zone: 'trunk' }))
    );
  });

  it('offers the zones of the vehicle type', async () => {
    mounted = await setup({ vehicleType: 'motorcycle' }).render();

    expect(button('Manubrio')).not.toBeNull();
    expect(button('Capot')).toBeNull();
  });

  it('cancels without sending anything', async () => {
    const { handlers, render } = setup();
    mounted = await render();

    await tap('Cancelar');

    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
    expect(handlers.onConfirm).not.toHaveBeenCalled();
  });

  it('names the confirm button as the caller asks', async () => {
    mounted = await setup({ confirmLabel: 'Agregar' }).render();

    expect(button('Agregar')).not.toBeNull();
    expect(button('Subir')).toBeNull();
  });
});
