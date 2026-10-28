import { describe, expect, it } from 'vitest';

import {
  describeOrderForCustomer,
  describeTimeInShop,
  parseOdometer,
  parseQuantity,
  validateOpenOrderForm,
  validateItemForm,
  toDraftItemCreates,
  toItemCreate,
  toOpenOrderForm,
  toServiceOrderCreate,
} from './service-orders.types';

import type { IntakeDraft } from '@/types/entities';

describe('parseOdometer', () => {
  it('reads thousands separators and blanks', () => {
    expect(parseOdometer('45.200')).toBe(45200);
    expect(parseOdometer(' ')).toBeNull();
    expect(parseOdometer('45,2')).toBeUndefined();
  });
});

describe('form validation', () => {
  it('requires a vehicle and odometer and rejects readings above the API limit', () => {
    const form = { vehicle: null, odometerIn: '', complaint: '', intake: {} as never, draft: null };
    expect(validateOpenOrderForm(form)).toEqual({
      vehicle: 'Completá este campo.',
      odometerIn: 'Completá este campo.',
    });
    expect(
      validateOpenOrderForm({
        ...form,
        vehicle: { id: 'v', label: 'Auto' },
        odometerIn: '100.000.000',
      })
    ).toHaveProperty('odometerIn');
    expect(
      validateOpenOrderForm({
        ...form,
        vehicle: { id: 'v', label: 'Auto' },
        odometerIn: '99.999.999',
      })
    ).toEqual({});
  });

  it('requires description, quantity and price and enforces the description limit', () => {
    const form = {
      kind: 'part' as const,
      catalogEntry: null,
      description: '',
      quantity: '',
      unitPrice: '',
    };
    // A blank price is allowed, as before: the item is saved at 0.
    expect(validateItemForm(form)).toEqual({
      description: 'Completá este campo.',
      quantity: 'Completá este campo.',
    });
    expect(
      validateItemForm({ ...form, description: 'Filtro', quantity: '1', unitPrice: 'abc' })
    ).toEqual({
      unitPrice: 'Escribí un precio válido.',
    });
    expect(
      validateItemForm({ ...form, description: 'x'.repeat(301), quantity: '1', unitPrice: '0' })
    ).toHaveProperty('description');
    expect(
      validateItemForm({ ...form, description: 'x'.repeat(300), quantity: '1', unitPrice: '0' })
    ).toEqual({});
  });
});

describe('parseQuantity', () => {
  it('accepts positive decimals with a comma', () => {
    expect(parseQuantity('1,5')).toBe(1.5);
    expect(parseQuantity('0')).toBeNull();
    expect(parseQuantity('dos')).toBeNull();
  });
});

describe('toItemCreate', () => {
  it('sends the catalog entry under the reference that matches the kind', () => {
    const item = toItemCreate({
      kind: 'part',
      catalogEntry: { id: 'part-1', label: 'Filtro' },
      description: 'Filtro',
      quantity: '2',
      unitPrice: '8.500',
    });

    expect(item).toEqual({
      kind: 'part',
      serviceTypeId: null,
      partId: 'part-1',
      description: 'Filtro',
      quantity: 2,
      unitPrice: 8500,
    });
  });
});

describe('describeTimeInShop', () => {
  const now = new Date('2026-10-15T12:00:00Z');

  it('says today for an order opened less than a day ago', () => {
    expect(describeTimeInShop('2026-10-15T01:00:00Z', now)).toBe('Hoy');
  });

  it('counts whole days after that', () => {
    expect(describeTimeInShop('2026-10-14T11:00:00Z', now)).toBe('Hace 1 día');
    expect(describeTimeInShop('2026-10-10T12:00:00Z', now)).toBe('Hace 5 días');
  });
});

describe('describeOrderForCustomer', () => {
  const order = {
    number: 128,
    status: 'finished' as const,
    total: 45000,
    vehicle: { id: 'vehicle-1', make: 'Fiat', model: 'Cronos', plate: 'AB123CD' },
    customer: { id: 'customer-1', name: 'Ana', phone: null },
  };

  it('tells the customer the vehicle is ready, with the total', () => {
    expect(describeOrderForCustomer(order, 'Taller Norte', 'PYG')).toMatch(
      /^Hola Ana, te escribimos de Taller Norte\. Tu Fiat Cronos patente AB123CD ya está listo para retirar \(orden #128\)\. Total: 45\.000 Gs\.$/
    );
  });

  it('changes the news with the status', () => {
    expect(
      describeOrderForCustomer({ ...order, status: 'waiting_parts' }, 'Taller Norte', 'ARS')
    ).toContain('está esperando repuestos');
  });
});

describe('an order from the assistant', () => {
  const draft: IntakeDraft = {
    id: 'draft-1',
    text: 'Hilux, cambio de aceite',
    transcript: null,
    photoCount: 1,
    createdAt: '2026-10-22T12:00:00.000Z',
    proposal: {
      vehicle: { id: 'v-1', make: 'Toyota', model: 'Hilux', plate: 'AB123CD' },
      vehicleHint: null,
      odometer: 152340,
      complaint: 'Cambio de aceite',
      notes: 'Cliente de flota',
      intake: {
        fuelLevel: 'half',
        priorDamage: 'Raspón',
        belongings: null,
        warningLights: ['oil'],
        observations: null,
      },
      items: [
        {
          kind: 'labor',
          serviceTypeId: 'st-1',
          partId: null,
          description: 'Cambio de aceite',
          quantity: 1,
          unitPrice: 50000,
        },
        {
          kind: 'part',
          serviceTypeId: null,
          partId: null,
          description: 'Aditivo',
          quantity: 2,
          unitPrice: null,
        },
      ],
      repairTemplate: null,
      questions: [],
      inferredFields: ['odometer'],
    },
  };
  it('fills the open-order form with every suggestion selected', () => {
    const form = toOpenOrderForm(draft);

    expect(form).toMatchObject({
      vehicle: { id: 'v-1', label: 'Toyota Hilux · AB123CD' },
      odometerIn: '152340',
      complaint: 'Cambio de aceite',
      intake: { fuelLevel: 'half', priorDamage: 'Raspón', warningLights: ['oil'] },
      draft: { id: 'draft-1', selectedItems: [0, 1] },
    });
  });

  it('opens the order linked to the draft, with its notes', () => {
    const create = toServiceOrderCreate(toOpenOrderForm(draft));

    expect(create).toMatchObject({
      vehicleId: 'v-1',
      odometerIn: 152340,
      notes: 'Cliente de flota',
      intakeDraftId: 'draft-1',
      intake: { fuelLevel: 'half' },
    });
  });

  it('adds only the items kept, something new at 0 for the shop to price', () => {
    const form = toOpenOrderForm(draft);
    const kept = form.draft ? { ...form.draft, selectedItems: [1] } : null;

    expect(kept ? toDraftItemCreates(kept) : []).toEqual([
      {
        kind: 'part',
        serviceTypeId: null,
        partId: null,
        description: 'Aditivo',
        quantity: 2,
        unitPrice: 0,
      },
    ]);
  });
});
