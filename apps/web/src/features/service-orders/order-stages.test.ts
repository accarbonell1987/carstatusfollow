import { describe, expect, it } from 'vitest';

import {
  daysInShop,
  deriveOrderStages,
  describeOrderSubtitle,
  formatStageDate,
} from './order-stages';

import type { ServiceOrderStatus, ServiceOrderStatusChange } from '@/types/entities';

const change = (
  from: ServiceOrderStatus | null,
  to: ServiceOrderStatus,
  at: string
): ServiceOrderStatusChange => ({ from, to, changedBy: { id: 'u1', name: 'Ana' }, at });

const base = {
  openedAt: '2026-10-20T10:00:00.000Z',
  finishedAt: null,
  deliveredAt: null,
};

const states = (result: ReturnType<typeof deriveOrderStages>) =>
  result.stages.map((stage) => stage.state);

describe('deriveOrderStages', () => {
  it('marks the current step, the done ones, and "next" on the one after', () => {
    const history = [
      change(null, 'received', '2026-10-20T10:00:00.000Z'),
      change('received', 'in_progress', '2026-10-21T09:00:00.000Z'),
    ];
    const result = deriveOrderStages({ ...base, status: 'in_progress' }, history);

    expect(result.isCancelled).toBe(false);
    expect(result.stages.map((stage) => stage.label)).toEqual([
      'Recibida',
      'En trabajo',
      'Esperando repuestos',
      'Lista para entregar',
      'Entregada',
    ]);
    expect(states(result)).toEqual(['done', 'current', 'upcoming', 'upcoming', 'upcoming']);
    expect(result.stages[0]?.reachedAt).toBe('2026-10-20T10:00:00.000Z');
    expect(result.stages[1]?.reachedAt).toBe('2026-10-21T09:00:00.000Z');
    expect(result.stages.map((stage) => stage.isNext)).toEqual([false, false, true, false, false]);
    expect(result.currentIndex).toBe(1);
  });

  it('shows a step the history never went through as skipped, without a date', () => {
    const history = [
      change(null, 'received', '2026-10-20T10:00:00.000Z'),
      change('received', 'in_progress', '2026-10-21T09:00:00.000Z'),
      change('in_progress', 'finished', '2026-10-22T18:00:00.000Z'),
    ];
    const result = deriveOrderStages(
      { ...base, status: 'finished', finishedAt: '2026-10-22T18:00:00.000Z' },
      history
    );

    expect(states(result)).toEqual(['done', 'done', 'skipped', 'current', 'upcoming']);
    expect(result.stages[2]?.reachedAt).toBeNull();
  });

  it('does not show dates for steps that are still ahead after a reopen', () => {
    const history = [
      change(null, 'received', '2026-10-20T10:00:00.000Z'),
      change('received', 'in_progress', '2026-10-21T09:00:00.000Z'),
      change('in_progress', 'finished', '2026-10-22T18:00:00.000Z'),
      change('finished', 'in_progress', '2026-10-23T08:00:00.000Z'),
    ];
    const result = deriveOrderStages({ ...base, status: 'in_progress' }, history);

    expect(states(result)).toEqual(['done', 'current', 'upcoming', 'upcoming', 'upcoming']);
    expect(result.stages[1]?.reachedAt).toBe('2026-10-23T08:00:00.000Z');
    expect(result.stages[3]?.reachedAt).toBeNull();
  });

  it('falls back to the order dates when the order has no history', () => {
    const result = deriveOrderStages(
      {
        status: 'delivered',
        openedAt: '2026-10-01T10:00:00.000Z',
        finishedAt: '2026-10-03T10:00:00.000Z',
        deliveredAt: '2026-10-04T10:00:00.000Z',
      },
      []
    );

    expect(result.stages[0]?.reachedAt).toBe('2026-10-01T10:00:00.000Z');
    expect(result.stages[3]?.reachedAt).toBe('2026-10-03T10:00:00.000Z');
    expect(result.stages[4]?.reachedAt).toBe('2026-10-04T10:00:00.000Z');
    // Without history nothing proves the work step happened or not: it stays done, undated.
    expect(result.stages[1]).toMatchObject({ state: 'done', reachedAt: null });
    // Waiting for parts is the exception, so it reads as skipped rather than invented.
    expect(result.stages[2]?.state).toBe('skipped');
  });

  it('keeps the step the order waits on as current', () => {
    const history = [
      change(null, 'received', '2026-10-20T10:00:00.000Z'),
      change('received', 'waiting_parts', '2026-10-21T09:00:00.000Z'),
    ];
    const result = deriveOrderStages({ ...base, status: 'waiting_parts' }, history);

    expect(states(result)).toEqual(['done', 'skipped', 'current', 'upcoming', 'upcoming']);
  });

  it('reports a cancelled order instead of a stepper', () => {
    const history = [
      change(null, 'received', '2026-10-20T10:00:00.000Z'),
      change('received', 'cancelled', '2026-10-21T09:00:00.000Z'),
    ];
    const result = deriveOrderStages({ ...base, status: 'cancelled' }, history);

    expect(result.isCancelled).toBe(true);
    expect(result.cancelledAt).toBe('2026-10-21T09:00:00.000Z');
    expect(result.stages).toEqual([]);
  });
});

describe('daysInShop', () => {
  it('counts whole days up to now while the vehicle is still there', () => {
    const now = new Date('2026-10-23T12:00:00.000Z');
    expect(daysInShop('2026-10-20T10:00:00.000Z', null, now)).toBe(3);
    expect(daysInShop('2026-10-23T08:00:00.000Z', null, now)).toBe(0);
  });

  it('stops counting when the order was delivered', () => {
    const now = new Date('2026-11-30T12:00:00.000Z');
    expect(daysInShop('2026-10-20T10:00:00.000Z', '2026-10-22T10:00:00.000Z', now)).toBe(2);
  });
});

describe('describeOrderSubtitle', () => {
  const vehicle = { make: 'Toyota', model: 'Hilux', plate: 'ABC 123' };
  const now = new Date('2026-10-23T12:00:00.000Z');

  it('joins the vehicle, the plate and the days in the shop', () => {
    expect(
      describeOrderSubtitle(
        { vehicle, status: 'in_progress', openedAt: base.openedAt, deliveredAt: null },
        now,
        'UTC'
      )
    ).toBe('Toyota Hilux · ABC 123 · 3 días en el taller');
  });

  it('uses the singular and "hoy" for the shortest stays', () => {
    const subtitle = (openedAt: string) =>
      describeOrderSubtitle(
        { vehicle, status: 'received', openedAt, deliveredAt: null },
        now,
        'UTC'
      );
    expect(subtitle('2026-10-22T10:00:00.000Z')).toBe(
      'Toyota Hilux · ABC 123 · 1 día en el taller'
    );
    expect(subtitle('2026-10-23T09:00:00.000Z')).toBe('Toyota Hilux · ABC 123 · Ingresó hoy');
  });

  it('says when it was delivered, and skips a missing plate', () => {
    expect(
      describeOrderSubtitle(
        {
          vehicle: { ...vehicle, plate: null },
          status: 'delivered',
          openedAt: base.openedAt,
          deliveredAt: '2026-10-22T21:10:00.000Z',
        },
        now,
        'UTC'
      )
    ).toBe('Toyota Hilux · Entregada el 22 oct');
  });
});

describe('formatStageDate', () => {
  it('reads like "22 oct · 21:10"', () => {
    expect(formatStageDate('2026-10-22T21:10:00.000Z', 'UTC')).toBe('22 oct · 21:10');
  });
});
