// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppointments } from './use-appointments';

import { inAct, renderHook } from '@/test-utils/render-hook';

const { appointments, pending } = vi.hoisted(() => ({
  appointments: { listByView: vi.fn() },
  pending: { refresh: vi.fn() },
}));

vi.mock('@core/core/react', () => ({ useDebouncedValue: <T>(value: T) => value }));
vi.mock('@/hooks/use-domain-services', () => ({ useDomainServices: () => ({ appointments }) }));
vi.mock('@/hooks/use-pending-appointments', () => ({ usePendingAppointments: () => pending }));

const pageOf = (id: string, total = 1) => ({ data: [{ id }], total, page: 1, pageSize: 20 });

beforeEach(() => {
  vi.clearAllMocks();
  appointments.listByView.mockResolvedValue(pageOf('any', 45));
});

describe('useAppointments search', () => {
  it('searches the chosen tab from its first page, and keeps the text across tabs', async () => {
    const hook = await renderHook(useAppointments, undefined);
    await inAct(() => {
      hook.result.nextPage();
    });
    expect(hook.result.page).toBe(2);

    await inAct(() => {
      hook.result.changeSearch(' beto ');
    });
    expect(appointments.listByView).toHaveBeenLastCalledWith({
      view: 'pending',
      search: 'beto',
      page: 1,
      pageSize: 20,
    });

    await inAct(() => {
      hook.result.changeView('past');
    });
    expect(appointments.listByView).toHaveBeenLastCalledWith({
      view: 'past',
      search: 'beto',
      page: 1,
      pageSize: 20,
    });
  });

  it('ignores an earlier search that answers late', async () => {
    const hook = await renderHook(useAppointments, undefined);
    let answerFirst: (page: ReturnType<typeof pageOf>) => void = () => undefined;
    appointments.listByView
      .mockReturnValueOnce(
        new Promise((resolve) => {
          answerFirst = resolve;
        })
      )
      .mockResolvedValueOnce(pageOf('second'));

    await inAct(() => {
      hook.result.changeSearch('be');
    });
    await inAct(() => {
      hook.result.changeSearch('beto');
    });
    await inAct(() => {
      answerFirst(pageOf('first', 9));
    });

    expect(hook.result.items.map((item) => item.id)).toEqual(['second']);
    expect(hook.result.total).toBe(1);
  });
});
