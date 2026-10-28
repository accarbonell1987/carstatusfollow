// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Photo, PortalOrder } from '../portal.types';

import { OrderCard } from './order-card';

import { renderComponent } from '@/test-utils/render-component';

vi.mock('@/hooks/use-domain-services', () => ({
  useDomainServices: () => ({ nomenclators: { listGroups: () => new Promise(() => undefined) } }),
}));

const order: PortalOrder = {
  id: 'o1',
  number: 12,
  status: 'in_progress',
  complaint: 'Golpe',
  diagnosis: null,
  odometerIn: null,
  items: [],
  subtotal: 0,
  tax: 0,
  total: 0,
  openedAt: '2026-10-20T10:00:00.000Z',
  finishedAt: null,
  deliveredAt: null,
};

const photo = (id: string, zone: Photo['zone']): Photo => ({
  id,
  contentType: 'image/jpeg',
  sizeBytes: 1,
  caption: null,
  isCover: false,
  slot: null,
  zone,
  url: `https://files/${id}`,
  thumbnailUrl: null,
  createdAt: '2026-10-20T10:00:00.000Z',
});

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});

describe('OrderCard photos', () => {
  it('captions each photo with the part of the vehicle it shows', async () => {
    mounted = await renderComponent(
      <OrderCard
        order={order}
        currency="PYG"
        usageUnit="km"
        isCurrent={false}
        photos={{
          photos: [photo('p1', 'front_right_door'), photo('p2', null), photo('p3', 'hood')],
          isLoading: false,
          loadError: null,
        }}
        onShowPhotos={vi.fn()}
        onOpenPhoto={vi.fn()}
      />
    );

    const captions = [...document.querySelectorAll('[data-slot="photo-zone"]')].map(
      (caption) => caption.textContent
    );
    expect(captions).toEqual(['Puerta delantera derecha', 'Capot']);
  });
});
