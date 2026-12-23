import { describe, expect, it, vi } from 'vitest';

import type { DashboardSummary } from '../domain/dashboard.js';
import { NotFoundError } from '../errors.js';

import { HomeSummaryService } from './home-summary.service.js';

const vehicle = { id: 'v1', make: 'Fiat', model: 'Uno', plate: 'ABC123' };
const customer = { id: 'c1', name: 'Ana' };
const attention = (
  id: string,
  kind: 'repair' | 'order' | 'appointment',
  reason: DashboardSummary['attention'][number]['reason'],
  title: string
) => ({
  id,
  kind,
  reason,
  title,
  description: null,
  vehicle,
  customer,
  openedAt: null,
  estimatedEndDate: null,
});

function dashboardSummary(revenue: number | null, hasMaintenance: boolean): DashboardSummary {
  return {
    generatedAt: '2026-12-23T12:00:00Z',
    today: '2026-12-23',
    timezone: 'America/Asuncion',
    stats: {
      weeks: [{ weekStart: '2026-12-21', opened: 3, delivered: 2, revenue }],
      workload: [],
      agenda: null,
      maintenance: hasMaintenance ? { overdue: 2, due: 1, upcoming: 9 } : null,
      mix: null,
    },
    counts: {
      openOrders: 7,
      inProgressOrders: 4,
      waitingPartsOrders: 1,
      readyForDeliveryOrders: 2,
      todayAppointments: 3,
      pendingRequests: 1,
    },
    attention: [
      attention('r1', 'repair', 'overdue_repair', 'Motor fundido'),
      attention('o1', 'order', 'waiting_parts', '#12'),
      attention('a1', 'appointment', 'pending_request', 'Service'),
      attention('o2', 'order', 'oldest_order', '#3'),
    ],
    appointments: [],
    repairs: [],
  };
}

function build(summary: DashboardSummary, shop: { id: string } | null = { id: 'shop-1' }) {
  const getSummary = vi.fn().mockResolvedValue(summary);
  const service = new HomeSummaryService({
    dashboard: { getSummary },
    shops: { findProfile: vi.fn().mockResolvedValue({ currency: 'PYG' }) },
    tenants: { findShopByTenant: vi.fn().mockResolvedValue(shop) },
  });
  return { service, getSummary };
}

const ALL_MODULES = [
  'carstatus-workshop',
  'carstatus-portal',
  'carstatus-maintenance',
  'carstatus-repairs',
];

describe('HomeSummaryService', () => {
  it('gives the owner every figure, the money included, within the six the IAM takes', async () => {
    const { service, getSummary } = build(dashboardSummary(1_250_000, true));

    const summary = await service.getSummary({
      tenantId: 'tenant-1',
      tenantRole: 'TenantAdmin',
      productRoles: [],
      moduleIds: ALL_MODULES,
    });

    expect(getSummary).toHaveBeenCalledWith('shop-1', 'owner', [
      'workshop',
      'portal',
      'maintenance',
      'repairs',
    ]);
    expect(summary.metrics.map(({ key, value }) => [key, value])).toEqual([
      ['open-orders', 7],
      ['waiting-parts', 1],
      ['ready', 2],
      ['appointments', 3],
      ['maintenance', 3],
      ['week-revenue', '1.250.000 Gs'],
    ]);
    expect(summary.shortcuts).toHaveLength(6);
    expect(summary.shortcuts.at(-1)).toEqual({ label: 'Configuración', path: '/settings' });
  });

  it('keeps money and settings from an advisor, and what the plan leaves out', async () => {
    const { service, getSummary } = build(dashboardSummary(null, false));

    const summary = await service.getSummary({
      tenantId: 'tenant-1',
      tenantRole: 'User',
      productRoles: ['front_desk'],
      moduleIds: ['carstatus-workshop'],
    });

    expect(getSummary).toHaveBeenCalledWith('shop-1', 'front_desk', ['workshop']);
    expect(summary.metrics.map(({ key }) => key)).toEqual(['open-orders', 'waiting-parts', 'ready']);
    expect(summary.shortcuts.map(({ label }) => label)).toEqual(['Nueva recepción', 'Tablero']);
  });

  it('lists only what has a problem, each linked to its page', async () => {
    const { service } = build(dashboardSummary(null, false));

    const { items } = await service.getSummary({
      tenantId: 'tenant-1',
      tenantRole: 'User',
      productRoles: [],
      moduleIds: ALL_MODULES,
    });

    expect(items).toEqual([
      {
        id: 'repair-r1',
        title: 'Motor fundido · Fiat Uno ABC123',
        detail: 'Pasó la fecha estimada · Ana',
        path: '/repairs/r1',
      },
      {
        id: 'order-o1',
        title: 'Orden #12 · Fiat Uno ABC123',
        detail: 'Espera repuestos · Ana',
        path: '/orders/o1',
      },
      {
        id: 'appointment-a1',
        title: 'Turno · Fiat Uno ABC123',
        detail: 'Pidió turno, falta confirmar · Ana',
        path: '/appointments',
      },
    ]);
  });

  it('says so when the tenant has no shop yet', async () => {
    const { service } = build(dashboardSummary(null, false), null);

    await expect(
      service.getSummary({
        tenantId: 'tenant-2',
        tenantRole: 'TenantAdmin',
        productRoles: [],
        moduleIds: [],
      })
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
