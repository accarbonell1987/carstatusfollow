// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ReceptionPhoto } from '../reception';

import { ReceptionPhotosCard } from './reception-photos-card';

import { renderComponent } from '@/test-utils/render-component';

const photo = (id: string, zone: ReceptionPhoto['zone']): ReceptionPhoto => ({
  id,
  prepared: { photo: new Blob(['x']), thumbnail: null },
  previewUrl: `blob:${id}`,
  zone,
});

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});

describe('ReceptionPhotosCard', () => {
  it('shows the zone under each tagged photo', async () => {
    mounted = await renderComponent(
      <ReceptionPhotosCard
        photos={[photo('a', 'front_right_door'), photo('b', null), photo('c', 'hood')]}
        maxPhotos={30}
        isDisabled={false}
        onAdd={vi.fn()}
        onRemove={vi.fn()}
      />
    );

    const labels = [...document.querySelectorAll('[data-slot="photo-zone"]')].map(
      (label) => label.textContent
    );
    expect(labels).toEqual(['Puerta delantera derecha', 'Capot']);
  });
});
