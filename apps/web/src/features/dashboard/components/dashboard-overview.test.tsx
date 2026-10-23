import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { DashboardOverview } from './dashboard-overview';

import type { DashboardSummary } from '@/types/dashboard';

// The shared badge is compiled with Next's JSX transform; Vitest's node renderer needs a JSX-safe stand-in.
vi.mock('@/shared/components', async () => {
  const { createElement } = await import('react');
  return {
    StatusBadge: ({ tone, children }: { tone: string; children: React.ReactNode }) =>
      createElement('span', { 'data-tone': tone }, children),
    InitialsAvatar: ({ name }: { name: string }) => createElement('span', null, name),
  };
});

const summary: DashboardSummary = {
  generatedAt: '2026-05-12T12:00:00.000Z',
  today: '2026-05-12',
  timezone: 'America/Asuncion',
  stats: {
    weeks: [],
    workload: [],
    agenda: null,
    maintenance: null,
    mix: null,
  },
  counts: {
    openOrders: 3,
    inProgressOrders: 2,
    waitingPartsOrders: 1,
    readyForDeliveryOrders: 1,
    todayAppointments: 0,
    pendingRequests: 4,
  },
  attention: [],
  appointments: [],
  repairs: [],
};

describe('operational dashboard', () => {
  it('shows exact counts, shop date and meaningful empty-list links', () => {
    const html = renderToStaticMarkup(
      <DashboardOverview
        summary={summary}
        canWriteRecords={false}
        currency="PYG"
        hasAppointments
        hasRepairs
      />
    );
    expect(html).toContain('America/Asuncion');
    expect(html).toContain('12');
    expect(html).toContain('4');
    expect(html).toContain('No hay turnos confirmados para hoy');
    expect(html).toContain('href="/appointments"');
    expect(html).not.toContain('Nuevo cliente');
  });

  it('leaves turnos and repairs out on a plan without them', () => {
    const html = renderToStaticMarkup(
      <DashboardOverview
        summary={summary}
        canWriteRecords={false}
        currency="PYG"
        hasAppointments={false}
        hasRepairs={false}
      />
    );
    expect(html).not.toContain('Pedidos por responder');
    expect(html).not.toContain('href="/appointments"');
    expect(html).toContain('Órdenes abiertas');
  });

  it('uses shop-local appointment time, translated priorities and stage counts', () => {
    const vehicle = { id: 'vehicle-1', make: 'Toyota', model: 'Hilux', plate: null };
    const customer = { id: 'customer-1', name: 'Rosa' };
    const populated: DashboardSummary = {
      ...summary,
      attention: [
        {
          id: 'repair-1',
          kind: 'repair',
          title: 'Motor',
          description: null,
          vehicle,
          customer,
          reason: 'paused_repair',
          openedAt: null,
          estimatedEndDate: null,
        },
      ],
      appointments: [
        {
          id: 'visit-1',
          scheduledAt: '2026-05-12T12:30:00.000Z',
          vehicle,
          customer,
          reason: null,
          serviceTypeName: null,
        },
      ],
      repairs: [
        {
          id: 'repair-1',
          number: 17,
          title: 'Motor',
          status: 'on_hold',
          vehicle,
          progress: { done: 2, total: 5, percent: 40 },
          currentStageTitle: 'Revisión',
          estimatedEndDate: null,
          holdReason: 'Esperando pieza',
        },
      ],
    };
    const html = renderToStaticMarkup(
      <DashboardOverview
        summary={populated}
        canWriteRecords={false}
        currency="PYG"
        hasAppointments
        hasRepairs
      />
    );
    expect(html).toContain('09:30');
    expect(html).toContain('Reparación en pausa');
    expect(html).toContain('2 de 5 etapas terminadas');
    expect(html).toContain('href="/repairs/repair-1"');
  });

  it('shows shop-local opened dates and date-only deadlines without inventing elapsed status time', () => {
    const vehicle = { id: 'vehicle-1', make: 'Toyota', model: 'Hilux', plate: null };
    const customer = { id: 'customer-1', name: 'Rosa' };
    const populated: DashboardSummary = {
      ...summary,
      today: '2026-05-12',
      timezone: 'Pacific/Honolulu',
      attention: [
        {
          id: 'order-1',
          kind: 'order',
          title: 'Orden #8',
          description: null,
          vehicle,
          customer,
          reason: 'oldest_order',
          openedAt: '2026-05-12T02:30:00.000Z',
          estimatedEndDate: null,
        },
        {
          id: 'repair-1',
          kind: 'repair',
          title: 'Motor',
          description: null,
          vehicle,
          customer,
          reason: 'overdue_repair',
          openedAt: null,
          estimatedEndDate: '2026-05-11',
        },
        {
          id: 'request-1',
          kind: 'appointment',
          title: 'Appointment request',
          description: null,
          vehicle,
          customer,
          reason: 'pending_request',
          openedAt: '2026-05-12T02:30:00.000Z',
          estimatedEndDate: null,
        },
      ],
      repairs: [
        {
          id: 'repair-1',
          number: 17,
          title: 'Motor',
          status: 'active',
          vehicle,
          progress: { done: 1, total: 3, percent: 33 },
          currentStageTitle: null,
          estimatedEndDate: '2026-05-11',
          holdReason: null,
        },
        {
          id: 'repair-2',
          number: 18,
          title: 'Caja',
          status: 'active',
          vehicle,
          progress: { done: 0, total: 2, percent: 0 },
          currentStageTitle: null,
          estimatedEndDate: '2026-05-12',
          holdReason: null,
        },
      ],
    };
    const html = renderToStaticMarkup(
      <DashboardOverview
        summary={populated}
        canWriteRecords={false}
        currency="PYG"
        hasAppointments
        hasRepairs
      />
    );
    expect(html).toContain('Abierta el 11/5/2026');
    expect(html).toContain('Solicitado el 11/5/2026');
    expect(html).toContain('Fecha estimada: 11/5/2026');
    expect(html).toContain('Fecha estimada: 12/5/2026');
    expect(html).toContain('Fecha vencida');
    expect(html).toContain('data-tone="danger"');
    expect(html).toContain('data-tone="info"');
    expect(html).toContain('Pedido de turno por responder');
    expect(html).not.toContain('Pedido de turno por responder · Rosa');
    expect(html).not.toContain('Appointment request');
    expect(html).not.toMatch(/días? (?:en espera|sin cambios|abierta)/);
  });

  it('only shows creation navigation to staff allowed to write records', () => {
    const html = renderToStaticMarkup(
      <DashboardOverview
        summary={summary}
        canWriteRecords
        currency="PYG"
        hasAppointments
        hasRepairs
      />
    );
    expect(html).toContain('Nuevo cliente');
    expect(html).toContain('href="/customers"');
  });
});
