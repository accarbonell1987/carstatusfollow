import { describe, expect, it } from 'vitest';

import {
  describeEstimate,
  describeReceptionKind,
  estimateDraft,
  FIRST_REPAIR_STAGE_TITLE,
  mergeDraftForm,
  mergeDraftFillingEmpty,
  suggestReceptionKind,
  summarizeReceptionForm,
  toDraftFormState,
  toRepairJobCreate,
} from './reception';
import type { OpenOrderFormData, OrderDraft } from './service-orders.types';

import { EMPTY_INTAKE_FORM } from '@/shared';
import type { IntakeProposal, RepairTemplate } from '@/types/entities';

const proposal: IntakeProposal = {
  vehicle: null,
  vehicleHint: null,
  odometer: null,
  complaint: null,
  notes: null,
  intake: {
    fuelLevel: null,
    priorDamage: null,
    belongings: null,
    warningLights: [],
    observations: null,
  },
  items: [
    {
      kind: 'labor',
      serviceTypeId: 's-1',
      partId: null,
      description: 'Cambio de pastillas',
      quantity: 1,
      unitPrice: 350000,
    },
    {
      kind: 'part',
      serviceTypeId: null,
      partId: 'p-1',
      description: 'Pastillas',
      quantity: 2,
      unitPrice: 190000,
    },
    {
      kind: 'part',
      serviceTypeId: null,
      partId: null,
      description: 'Líquido de frenos',
      quantity: 1,
      unitPrice: null,
    },
  ],
  repairTemplate: null,
  questions: [],
  inferredFields: [],
};

const draft = (overrides: Partial<OrderDraft> = {}): OrderDraft => ({
  id: 'd-1',
  proposal,
  selectedItems: [0, 1, 2],
  ...overrides,
});

const form = (overrides: Partial<OpenOrderFormData> = {}): OpenOrderFormData => ({
  vehicle: null,
  odometerIn: '',
  complaint: '',
  intake: EMPTY_INTAKE_FORM,
  draft: null,
  ...overrides,
});

describe('suggestReceptionKind', () => {
  it('proposes a repair only when the assistant found a template of stages', () => {
    expect(suggestReceptionKind(null)).toBe('order');
    expect(suggestReceptionKind(draft())).toBe('order');
    expect(
      suggestReceptionKind(
        draft({ proposal: { ...proposal, repairTemplate: { id: 't-1', name: 'Motor' } } })
      )
    ).toBe('repair');
  });
});

describe('describeReceptionKind', () => {
  it('says when the person went against the suggestion', () => {
    expect(describeReceptionKind('order', 'repair', null)).toContain('sugería una reparación');
    expect(describeReceptionKind('repair', 'order', 'Motor')).toContain('«Motor»');
  });
});

describe('mergeDraftForm', () => {
  it('keeps what the person chose when the draft did not find it', () => {
    const vehicle = { id: 'v-1', label: 'Toyota Corolla · ABC 123' };
    const merged = mergeDraftForm(
      form({
        vehicle,
        odometerIn: '84300',
        intake: { ...EMPTY_INTAKE_FORM, belongings: 'Llave' },
      }),
      form({
        complaint: 'Ruido al frenar',
        intake: { ...EMPTY_INTAKE_FORM, fuelLevel: 'half', warningLights: ['brakes'] },
        draft: draft(),
      })
    );

    expect(merged).toMatchObject({
      vehicle,
      odometerIn: '84300',
      complaint: 'Ruido al frenar',
      intake: { fuelLevel: 'half', warningLights: ['brakes'], belongings: 'Llave' },
      draft: { id: 'd-1' },
    });
  });
});

describe('mergeDraftForm: first draft', () => {
  it('lets the draft win and selects every item, as before', () => {
    const merged = mergeDraftForm(
      form({ complaint: 'Ruido', draft: draft({ selectedItems: [0] }) }),
      form({ complaint: 'Ruido al frenar', draft: draft() })
    );

    expect(merged.complaint).toBe('Ruido al frenar');
    expect(merged.draft?.selectedItems).toEqual([0, 1, 2]);
  });
});

describe('mergeDraftFillingEmpty', () => {
  it('fills only the empty boxes and keeps what the person has', () => {
    const vehicle = { id: 'v-1', label: 'Toyota Corolla · ABC 123' };
    const merged = mergeDraftFillingEmpty(
      form({
        complaint: 'Lo que escribí',
        intake: { ...EMPTY_INTAKE_FORM, belongings: 'Llave', warningLights: ['oil'] },
        draft: draft(),
      }),
      form({
        vehicle,
        odometerIn: '84300',
        complaint: 'Lo que dice la IA',
        intake: {
          ...EMPTY_INTAKE_FORM,
          fuelLevel: 'half',
          belongings: 'Gato',
          warningLights: ['brakes'],
        },
        draft: draft({ id: 'd-2' }),
      })
    );

    expect(merged).toMatchObject({
      vehicle,
      odometerIn: '84300',
      complaint: 'Lo que escribí',
      intake: { fuelLevel: 'half', belongings: 'Llave', warningLights: ['oil'] },
      draft: { id: 'd-2' },
    });
  });

  it('keeps unchecked the items that come back and selects the new ones', () => {
    const extra = {
      kind: 'labor' as const,
      serviceTypeId: 's-9',
      partId: null,
      description: 'Alineación',
      quantity: 1,
      unitPrice: null,
    };
    const merged = mergeDraftFillingEmpty(
      form({ draft: draft({ selectedItems: [1] }) }),
      form({
        draft: draft({
          id: 'd-2',
          proposal: { ...proposal, items: [extra, ...proposal.items] },
          selectedItems: [0, 1, 2, 3],
        }),
      })
    );

    // Alineación is new; the pads labor (s-1) was unchecked; the pads part (p-1) was kept;
    // the brake fluid has no catalog id and matches by description.
    expect(merged.draft?.selectedItems).toEqual([0, 2]);
  });
});

describe('toDraftFormState', () => {
  it('sends nothing when the person has typed nothing', () => {
    expect(toDraftFormState(form())).toBeNull();
    expect(toDraftFormState(form({ complaint: '   ', odometerIn: ' ' }))).toBeNull();
  });

  it('sends only what is filled, with the names the draft answer uses', () => {
    const state = toDraftFormState(
      form({
        odometerIn: '84.300',
        complaint: ' Ruido al frenar ',
        intake: {
          ...EMPTY_INTAKE_FORM,
          fuelLevel: 'half',
          warningLights: ['oil'],
          damageZones: [{ zone: 'front_bumper', note: 'Rayón' }],
          belongings: 'Llave de rueda',
        },
      })
    );

    expect(state).toEqual({
      complaint: 'Ruido al frenar',
      odometer: 84300,
      intake: {
        fuelLevel: 'half',
        warningLights: ['oil'],
        damageZones: [{ zone: 'front_bumper', note: 'Rayón' }],
        belongings: 'Llave de rueda',
      },
    });
  });

  it('cuts texts and the odometer to what the API takes, so a long box never fails the draft', () => {
    const state = toDraftFormState(
      form({
        odometerIn: '123456789012',
        complaint: 'x'.repeat(2500),
        intake: { ...EMPTY_INTAKE_FORM, observations: 'y'.repeat(2500) },
      })
    );

    expect(state?.complaint).toHaveLength(2000);
    expect(state?.intake?.observations).toHaveLength(2000);
    expect(state?.odometer).toBe(99_999_999);
  });
});

describe('estimateDraft', () => {
  it('adds the kept items with a price and counts the ones without', () => {
    expect(estimateDraft(draft())).toEqual({ total: 730000, unpriced: 1 });
    expect(estimateDraft(draft({ selectedItems: [0] }))).toEqual({ total: 350000, unpriced: 0 });
    expect(describeEstimate(draft(), 'PYG')).toBe('730.000 Gs + 1 sin precio');
  });
});

describe('toRepairJobCreate', () => {
  it('copies the template stages when there is one', () => {
    const template: RepairTemplate = {
      id: 't-1',
      name: 'Cigüeñal fundido',
      summary: null,
      stages: [
        { title: 'Desarme', customerNote: null, isExternal: false, estimatedAmount: 500000 },
        { title: 'Rectificado', customerNote: 'Afuera', isExternal: true, estimatedAmount: null },
      ],
      createdAt: '',
      updatedAt: '',
    };

    expect(toRepairJobCreate('v-1', 'Golpe de motor', template)).toMatchObject({
      vehicleId: 'v-1',
      title: 'Cigüeñal fundido',
      summary: 'Golpe de motor',
      stages: [{ title: 'Desarme' }, { title: 'Rectificado', isExternal: true }],
    });
  });

  it('starts with a diagnosis stage and a title from the complaint without one', () => {
    const repair = toRepairJobCreate('v-1', 'Ruido en el motor\nViene de lejos', null);

    expect(repair.title).toBe('Ruido en el motor');
    expect(repair.stages).toEqual([{ title: FIRST_REPAIR_STAGE_TITLE }]);
    expect(toRepairJobCreate('v-1', '  ', null).title).toBe('Reparación');
    expect(toRepairJobCreate('v-1', `${'palabra '.repeat(20)}fin`, null).title).toMatch(/…$/);
  });
});

describe('summarizeReceptionForm', () => {
  it('has one line per box, saying what is still missing', () => {
    const rows = summarizeReceptionForm(
      form({ odometerIn: '84.300', intake: { ...EMPTY_INTAKE_FORM, warningLights: ['oil'] } }),
      3
    );

    expect(Object.fromEntries(rows.map((row) => [row.label, row.value]))).toEqual({
      Kilometraje: '84.300 km',
      Combustible: 'Sin cargar',
      Testigos: '1 encendido',
      'Daños previos': 'Ninguno',
      Fotos: '3',
      Deja: 'Nada anotado',
    });
  });
});
