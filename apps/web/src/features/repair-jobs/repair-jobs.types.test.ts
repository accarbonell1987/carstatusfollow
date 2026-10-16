import { describe, expect, it } from 'vitest';

import {
  EMPTY_STAGE_FORM,
  costsByStage,
  describeRepairForCustomer,
  isRepairJobFormComplete,
  moveStage,
  sortByAttention,
  toRepairJobCreate,
  toStageCreate,
  toStageFormData,
  type RepairJob,
  type RepairStage,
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
