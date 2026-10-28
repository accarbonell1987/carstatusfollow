import { describe, expect, it } from 'vitest';

import {
  EMPTY_STAGE_FORM,
  validateStageForm,
  validateRepairJobForm,
  validateTemplateForm,
  validateRepairDetailsForm,
  validateSaveTemplateForm,
  validateHoldForm,
  applyTemplate,
  costsByStage,
  describeRepairForCustomer,
  isRepairJobFormComplete,
  moveStage,
  sortByAttention,
  toRepairJobCreate,
  toStageCreate,
  toStageFormData,
  toRepairTemplateCreate,
  toTemplateFormData,
  toTemplateFromRepair,
  type RepairJob,
  type RepairJobFormData,
  type RepairStage,
  type RepairTemplate,
} from './repair-jobs.types';

const stage = (id: string, overrides: Partial<RepairStage> = {}): RepairStage => ({
  id,
  position: 0,
  title: `Etapa ${id}`,
  customerNote: null,
  isExternal: false,
  estimatedAmount: null,
  estimatedEndDate: null,
  isSkipped: false,
  state: 'pending',
  order: null,
  ...overrides,
});

const job = (overrides: Partial<RepairJob> = {}): RepairJob => ({
  id: 'job-1',
  number: 3,
  status: 'active',
  vehicle: { id: 'v1', make: 'Ford', model: 'Focus', plate: 'AB123CD' },
  customer: { id: 'c1', name: 'Ana', phone: null },
  title: 'Motor: cigüeñal fundido',
  summary: null,
  estimatedEndDate: null,
  areCostsVisible: true,
  holdReason: null,
  currentStageId: null,
  progress: { done: 1, total: 3, percent: 33 },
  costs: { estimated: 0, spent: 0, labor: 0, parts: 0 },
  startedAt: '2026-10-01T12:00:00.000Z',
  finishedAt: null,
  cancelledAt: null,
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:00:00.000Z',
  stages: [],
  ...overrides,
});

const order = (status: NonNullable<RepairStage['order']>['status'], total: number) => ({
  id: `order-${status}`,
  number: 7,
  status,
  total,
  laborTotal: total,
  partsTotal: 0,
  openedAt: '2026-10-02T12:00:00.000Z',
  finishedAt: null,
});

describe('submit validation', () => {
  it('accepts a stage without an estimated amount, as the previous gate did', () => {
    expect(validateStageForm({ ...EMPTY_STAGE_FORM, title: 'Motor' })).toEqual({});
  });
  it('reports missing stage title and invalid amount', () => {
    expect(validateStageForm({ ...EMPTY_STAGE_FORM, estimatedAmount: 'abc' })).toHaveProperty(
      'title'
    );
    expect(
      validateStageForm({ ...EMPTY_STAGE_FORM, title: 'Motor', estimatedAmount: 'abc' })
    ).toHaveProperty('estimatedAmount');
  });
  it('accepts a repair with one complete stage', () => {
    expect(
      validateRepairJobForm({
        vehicle: { id: 'v', label: 'Auto' },
        title: 'Motor',
        summary: '',
        estimatedEndDate: '',
        areCostsVisible: false,
        stages: [{ ...EMPTY_STAGE_FORM, title: 'Etapa' }],
      })
    ).toEqual({});
  });
  it('reports missing repair stages', () => {
    expect(
      validateRepairJobForm({
        vehicle: null,
        title: '',
        summary: '',
        estimatedEndDate: '',
        areCostsVisible: false,
        stages: [],
      })
    ).toHaveProperty('stages');
  });
  it('accepts a template with one complete stage', () => {
    expect(
      validateTemplateForm({
        name: 'Motor',
        summary: '',
        stages: [{ ...EMPTY_STAGE_FORM, title: 'Etapa' }],
      })
    ).toEqual({});
  });
});

describe('remaining repair dialog validation', () => {
  it('requires a details title but accepts the previously valid title alone', () => {
    expect(
      validateRepairDetailsForm({
        title: '',
        summary: '',
        estimatedEndDate: '',
        areCostsVisible: false,
      })
    ).toHaveProperty('title');
    expect(
      validateRepairDetailsForm({
        title: 'Motor',
        summary: '',
        estimatedEndDate: '',
        areCostsVisible: false,
      })
    ).toEqual({});
  });
  it('requires a template name and at least one stage, while accepting both together', () => {
    expect(validateSaveTemplateForm({ name: '', stageCount: 0 })).toHaveProperty('name');
    expect(validateSaveTemplateForm({ name: 'Motor', stageCount: 0 })).toHaveProperty('stageCount');
    expect(validateSaveTemplateForm({ name: 'Motor', stageCount: 1 })).toEqual({});
  });
  it('requires a hold reason but accepts the previously valid reason alone', () => {
    expect(validateHoldForm({ reason: ' ' })).toHaveProperty('reason');
    expect(validateHoldForm({ reason: 'Esperando repuesto' })).toEqual({});
  });
});

describe('toStageCreate', () => {
  it('sends blanks as null and reads the amount with a comma', () => {
    expect(
      toStageCreate({ ...EMPTY_STAGE_FORM, title: ' Rectificado ', estimatedAmount: '150.000,50' })
    ).toEqual({
      title: 'Rectificado',
      customerNote: null,
      isExternal: false,
      estimatedAmount: 150000.5,
      estimatedEndDate: null,
    });
  });

  it('round-trips through the form', () => {
    const original = stage('a', { estimatedAmount: 1200.5, estimatedEndDate: '2026-10-30' });
    expect(toStageCreate(toStageFormData(original))).toMatchObject({
      estimatedAmount: 1200.5,
      estimatedEndDate: '2026-10-30',
    });
  });
});

describe('isRepairJobFormComplete', () => {
  const form = {
    vehicle: { id: 'v1', label: 'Ford Focus' },
    title: 'Motor',
    summary: '',
    estimatedEndDate: '',
    areCostsVisible: true,
    stages: [{ ...EMPTY_STAGE_FORM, title: 'Desarme' }],
  };

  it('needs a vehicle, a title and stages with valid amounts', () => {
    expect(isRepairJobFormComplete(form)).toBe(true);
    expect(isRepairJobFormComplete({ ...form, vehicle: null })).toBe(false);
    expect(isRepairJobFormComplete({ ...form, stages: [] })).toBe(false);
    expect(
      isRepairJobFormComplete({
        ...form,
        stages: [{ ...EMPTY_STAGE_FORM, title: 'Desarme', estimatedAmount: 'mucho' }],
      })
    ).toBe(false);
  });

  it('turns into the create payload with the picked vehicle', () => {
    expect(toRepairJobCreate(form)).toMatchObject({ vehicleId: 'v1', summary: null });
  });
});

describe('moveStage', () => {
  const stages = [stage('a'), stage('b'), stage('c')];

  it('swaps a stage with its neighbour', () => {
    expect(moveStage(stages, 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(moveStage(stages, 'b', 1)).toEqual(['a', 'c', 'b']);
  });

  it('leaves the order alone at the edges', () => {
    expect(moveStage(stages, 'a', -1)).toEqual(['a', 'b', 'c']);
    expect(moveStage(stages, 'c', 1)).toEqual(['a', 'b', 'c']);
  });
});

describe('sortByAttention', () => {
  it('puts paused and late repairs first, then the oldest', () => {
    const recent = job({ id: 'recent', startedAt: '2026-10-10T00:00:00.000Z' });
    const old = job({ id: 'old', startedAt: '2026-09-01T00:00:00.000Z' });
    const paused = job({ id: 'paused', status: 'on_hold', startedAt: '2026-10-12T00:00:00.000Z' });
    const late = job({ id: 'late', startedAt: '2026-10-11T00:00:00.000Z' });
    const sorted = sortByAttention([recent, old, paused, late], (item) => item.id === 'late');
    expect(sorted.map((item) => item.id)).toEqual(['late', 'paused', 'old', 'recent']);
  });
});

describe('costsByStage', () => {
  it('counts what each order cost, but not a cancelled one', () => {
    const costs = costsByStage(
      job({
        stages: [
          stage('a', { order: order('finished', 500) }),
          stage('b', { order: order('cancelled', 300) }),
          stage('c'),
        ],
      })
    );
    expect(costs.map((item) => item.spent)).toEqual([500, 0, 0]);
  });
});

describe('describeRepairForCustomer', () => {
  it('names the current stage while it is going', () => {
    const message = describeRepairForCustomer(
      job({ stages: [stage('a'), stage('b')], currentStageId: 'b' }),
      'Taller Sur'
    );
    expect(message).toContain('Taller Sur');
    expect(message).toContain('va 1 de 3 etapas. Ahora: Etapa b.');
  });

  it('gives the reason when it is paused', () => {
    expect(
      describeRepairForCustomer(
        job({ status: 'on_hold', holdReason: 'esperamos la rectificadora' }),
        'Taller Sur'
      )
    ).toContain('está pausada: esperamos la rectificadora.');
  });
});

const template: RepairTemplate = {
  id: 'tpl-1',
  name: 'Cigüeñal fundido',
  summary: 'Desarmamos, rectificamos y armamos.',
  stages: [
    { title: 'Desarme', customerNote: null, isExternal: false, estimatedAmount: 1500.5 },
    {
      title: 'Rectificado',
      customerNote: 'Lo hace la rectificadora.',
      isExternal: true,
      estimatedAmount: null,
    },
  ],
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
};

describe('applyTemplate', () => {
  it('fills the title, explanation and stages, keeping the vehicle and the costs switch', () => {
    const form: RepairJobFormData = {
      vehicle: { id: 'v1', label: 'Ford Focus' },
      title: '',
      summary: '',
      estimatedEndDate: '2026-11-01',
      areCostsVisible: false,
      stages: [EMPTY_STAGE_FORM],
    };

    const applied = applyTemplate(form, template);

    expect(applied).toMatchObject({
      vehicle: form.vehicle,
      title: 'Cigüeñal fundido',
      summary: 'Desarmamos, rectificamos y armamos.',
      estimatedEndDate: '2026-11-01',
      areCostsVisible: false,
    });
    expect(applied.stages).toEqual([
      {
        title: 'Desarme',
        customerNote: '',
        isExternal: false,
        estimatedAmount: '1500,5',
        estimatedEndDate: '',
      },
      {
        title: 'Rectificado',
        customerNote: 'Lo hace la rectificadora.',
        isExternal: true,
        estimatedAmount: '',
        estimatedEndDate: '',
      },
    ]);
  });
});

describe('toRepairTemplateCreate', () => {
  it('round-trips a template through its form without dates', () => {
    expect(toRepairTemplateCreate(toTemplateFormData(template))).toEqual({
      name: template.name,
      summary: template.summary,
      stages: template.stages,
    });
  });
});

describe('toTemplateFromRepair', () => {
  it('keeps the planned stages in order and leaves the skipped ones out', () => {
    const planned = job({
      summary: 'Motor fundido.',
      stages: [
        stage('a', { title: 'Desarme', estimatedAmount: 100 }),
        stage('b', { title: 'Pintura', isSkipped: true, state: 'skipped' }),
        stage('c', { title: 'Rectificado', isExternal: true, customerNote: 'Afuera.' }),
      ],
    });

    expect(toTemplateFromRepair(planned, ' Cigüeñal ')).toEqual({
      name: 'Cigüeñal',
      summary: 'Motor fundido.',
      stages: [
        { title: 'Desarme', customerNote: null, isExternal: false, estimatedAmount: 100 },
        { title: 'Rectificado', customerNote: 'Afuera.', isExternal: true, estimatedAmount: null },
      ],
    });
  });
});
