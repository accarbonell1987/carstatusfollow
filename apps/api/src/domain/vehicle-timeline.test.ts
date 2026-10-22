import { describe, expect, it } from 'vitest';

import type { ServiceOrder, ServiceOrderItem } from './service-order.js';
import { suppliesOf, totalsOf } from './vehicle-timeline.js';

let nextId = 1;

function item(overrides: Partial<ServiceOrderItem>): ServiceOrderItem {
  return {
    id: `item-${String(nextId++)}`,
    kind: 'part',
    serviceTypeId: null,
    partId: null,
    description: 'Aceite 5W30',
    quantity: 1,
    unitPrice: 0,
    lineTotal: 0,
    ...overrides,
  };
}

function order(
  openedAt: string,
  status: ServiceOrder['status'],
  items: ServiceOrderItem[],
  total = 0
): ServiceOrder {
  return {
    id: `order-${String(nextId++)}`,
    number: nextId,
    status,
    vehicle: { id: 'vehicle-1', make: 'Fiat', model: 'Cronos', plate: 'AB123CD' },
    customer: { id: 'customer-1', name: 'Ana', phone: null },
    complaint: null,
    total,
    openedAt: new Date(openedAt),
    updatedAt: new Date(openedAt),
    notifyCustomer: true,
    odometerIn: null,
    diagnosis: null,
    notes: null,
    subtotal: total,
    tax: 0,
    finishedAt: null,
    deliveredAt: null,
    createdAt: new Date(openedAt),
    items,
  };
}

describe('totalsOf', () => {
  it('adds up only the orders whose work was finished', () => {
    const totals = totalsOf([
      order(
        '2026-01-10',
        'delivered',
        [item({ kind: 'labor', lineTotal: 100 }), item({ lineTotal: 50 })],
        150
      ),
      order('2026-05-02', 'finished', [item({ lineTotal: 30.5 })], 30.5),
      order('2026-09-01', 'in_progress', [item({ kind: 'labor', lineTotal: 999 })], 999),
    ]);

    expect(totals).toEqual({
      visitCount: 2,
      spent: 180.5,
      labor: 100,
      parts: 80.5,
      firstVisitAt: new Date('2026-01-10'),
      lastVisitAt: new Date('2026-05-02'),
    });
  });

  it('has no visits for a vehicle without finished work', () => {
    expect(totalsOf([])).toMatchObject({ visitCount: 0, firstVisitAt: null, lastVisitAt: null });
  });
});

describe('suppliesOf', () => {
  it('groups parts by catalog entry, or by name when typed by hand, most used first', () => {
    const supplies = suppliesOf([
      order('2026-01-10', 'delivered', [
        item({ partId: 'oil', description: 'Aceite 5W-30', quantity: 4, lineTotal: 40 }),
        item({ description: 'Lamparita H4', quantity: 1, lineTotal: 5 }),
      ]),
      order('2026-05-02', 'finished', [
        item({ partId: 'oil', description: 'Aceite 5W30 sintético', quantity: 4, lineTotal: 48 }),
        item({ description: ' lamparita h4 ', quantity: 2, lineTotal: 10 }),
        item({ kind: 'labor', description: 'Cambio de aceite', lineTotal: 20 }),
      ]),
      order('2026-09-01', 'cancelled', [item({ partId: 'oil', quantity: 4, lineTotal: 48 })]),
    ]);

    expect(supplies).toEqual([
      {
        partId: 'oil',
        description: 'Aceite 5W30 sintético',
        quantity: 8,
        orderCount: 2,
        spent: 88,
        lastUsedAt: new Date('2026-05-02'),
      },
      {
        partId: null,
        description: ' lamparita h4 ',
        quantity: 3,
        orderCount: 2,
        spent: 15,
        lastUsedAt: new Date('2026-05-02'),
      },
    ]);
  });
});
