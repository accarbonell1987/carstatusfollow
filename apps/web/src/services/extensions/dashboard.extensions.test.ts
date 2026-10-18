import { describe, expect, it, vi } from 'vitest';

import { createDashboardExtensions } from './dashboard.extensions';

import { coreServices } from '@/lib/services';
import { getDomainServices, resetDomainServices } from '@/services/domain-services';

const summary = {
  generatedAt: '2026-05-12T12:00:00.000Z',
  today: '2026-05-12',
  timezone: 'America/Asuncion',
  counts: {
    openOrders: 1,
    inProgressOrders: 1,
    waitingPartsOrders: 0,
    readyForDeliveryOrders: 0,
    todayAppointments: 0,
    pendingRequests: 0,
  },
  attention: [],
  appointments: [],
  repairs: [],
};

describe('dashboard public service', () => {
  it('gets the unwrapped summary from the dashboard endpoint without a caller shop id', async () => {
    const get = vi.fn().mockResolvedValue(summary);
    const extensions = createDashboardExtensions(
      { get } as unknown as Parameters<typeof createDashboardExtensions>[0],
      '/dashboard'
    );
    await expect(extensions.getSummary()).resolves.toEqual(summary);
    expect(get).toHaveBeenCalledWith('/dashboard');
  });

  it('propagates failed summaries instead of returning empty counts', async () => {
    const failure = new Error('offline');
    const get = vi.fn().mockRejectedValue(failure);
    const extensions = createDashboardExtensions(
      { get } as unknown as Parameters<typeof createDashboardExtensions>[0],
      '/dashboard'
    );
    await expect(extensions.getSummary()).rejects.toBe(failure);
  });

  it('registers the dashboard resource in the domain services singleton', () => {
    resetDomainServices();
    const createService = vi.spyOn(coreServices, 'createService');
    const services = getDomainServices();
    expect(services.dashboard.getSummary).toBeTypeOf('function');
    expect(createService).toHaveBeenCalledWith('/dashboard', createDashboardExtensions);
    expect(getDomainServices()).toBe(services);
    createService.mockRestore();
    resetDomainServices();
  });
});
