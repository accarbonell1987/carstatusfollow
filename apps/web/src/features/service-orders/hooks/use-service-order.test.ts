// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useServiceOrder } from './use-service-order';

import { inAct, renderHook } from '@/test-utils/render-hook';

const { toast, serviceOrders } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  serviceOrders: { getDetail: vi.fn(), addItem: vi.fn() },
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('@/hooks/use-domain-services', () => ({ useDomainServices: () => ({ serviceOrders }) }));

const item = { kind: 'labor' as const, description: 'Cambio de aceite', quantity: 1, unitPrice: 1 };

beforeEach(() => {
  vi.clearAllMocks();
  serviceOrders.getDetail.mockResolvedValue({ id: 'order-1', items: [] });
});

describe('useServiceOrder.addItemQuietly', () => {
  it('adds the item and takes the new version of the order, without a toast or a busy state', async () => {
    serviceOrders.addItem.mockResolvedValue({ id: 'order-1', items: [{ id: 'item-1' }] });
    const hook = await renderHook(useServiceOrder, 'order-1');

    const isAdded = await inAct(() => hook.result.addItemQuietly(item));

    expect(isAdded).toBe(true);
    expect(serviceOrders.addItem).toHaveBeenCalledWith('order-1', item);
    expect(hook.result.order).toEqual({ id: 'order-1', items: [{ id: 'item-1' }] });
    expect(hook.result.isSaving).toBe(false);
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('says it failed and leaves the order as it was', async () => {
    serviceOrders.addItem.mockRejectedValue(new Error('boom'));
    const hook = await renderHook(useServiceOrder, 'order-1');

    const isAdded = await inAct(() => hook.result.addItemQuietly(item));

    expect(isAdded).toBe(false);
    expect(hook.result.order).toEqual({ id: 'order-1', items: [] });
    expect(toast.error).not.toHaveBeenCalled();
  });
});
