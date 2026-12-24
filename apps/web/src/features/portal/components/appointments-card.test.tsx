// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PortalAppointment } from '../portal.types';

import { AppointmentsCard } from './appointments-card';

import { button, click, renderComponent } from '@/test-utils/render-component';

vi.mock('@/hooks/use-domain-services', () => ({
  useDomainServices: () => ({ nomenclators: { listGroups: () => new Promise(() => undefined) } }),
}));

// The animated drawing of a closed visit needs a canvas; jsdom has none.
vi.mock('@/shared/components/lottie-scene', () => ({ LottieScene: () => null }));

const now = new Date('2026-10-16T10:00:00.000Z');
const later = '2026-10-20T12:30:00.000Z';
const earlier = '2026-10-15T12:30:00.000Z';

const appointment = (overrides: Partial<PortalAppointment>): PortalAppointment => ({
  id: 'a1',
  status: 'confirmed',
  vehicle: { id: 'v1', make: 'Fiat', model: 'Cronos', plate: 'AB123CD' },
  serviceType: null,
  reason: null,
  preferredDate: '2026-10-20',
  preferredSlot: 'morning',
  scheduledAt: later,
  shopMessage: null,
  createdAt: earlier,
  updatedAt: earlier,
  ...overrides,
});

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});

describe('AppointmentsCard calendar button', () => {
  const show = async (shown: PortalAppointment, onAddToCalendar = vi.fn()) => {
    mounted = await renderComponent(
      <AppointmentsCard
        title="Tus turnos"
        appointments={[shown]}
        now={now}
        showVehicle={false}
        cancellingId={null}
        onCancel={vi.fn()}
        downloadingId={null}
        onAddToCalendar={onAddToCalendar}
      />
    );
    return onAddToCalendar;
  };

  it('adds a confirmed visit still ahead', async () => {
    const onAddToCalendar = await show(appointment({}));

    await click(button('Agregar al calendario'));

    expect(onAddToCalendar).toHaveBeenCalledWith(appointment({}));
  });

  it.each([
    ['waiting for the shop', appointment({ status: 'requested', scheduledAt: null })],
    ['already held', appointment({ scheduledAt: earlier })],
    ['declined', appointment({ status: 'declined' })],
    ['cancelled', appointment({ status: 'cancelled' })],
  ])('is not offered when %s', async (_case, shown) => {
    await show(shown);

    expect(button('Agregar al calendario')).toBeNull();
  });
});
