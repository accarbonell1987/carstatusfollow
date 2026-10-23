import { describe, expect, it } from 'vitest';

import {
  describeCurrentStage,
  describeProgress,
  isRepairLate,
  matchesQuickFilters,
  stageBarStateOf,
} from './repair-job-list';
import type { RepairJob, RepairStage } from './repair-jobs.types';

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
  title: 'Motor fundido',
  summary: null,
  estimatedEndDate: null,
  areCostsVisible: true,
  holdReason: null,
  currentStageId: 's2',
  progress: { done: 1, total: 3, percent: 33 },
  costs: { estimated: 0, spent: 0, labor: 0, parts: 0 },
  startedAt: '2026-10-01T12:00:00.000Z',
  finishedAt: null,
  cancelledAt: null,
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:00:00.000Z',
  stages: [
    stage('s1', { state: 'done' }),
    stage('s2', { title: 'Rectificación', isExternal: true, estimatedEndDate: '2026-10-20' }),
    stage('s3', { isSkipped: true, state: 'skipped' }),
  ],
  ...overrides,
});

describe('repair list', () => {
  it('names the current stage and where it happens', () => {
    expect(describeCurrentStage(job())).toBe('Etapa actual: Rectificación · afuera del taller');
    expect(describeCurrentStage(job({ currentStageId: null }))).toBe('Todas las etapas listas');
    expect(describeCurrentStage(job({ status: 'on_hold', holdReason: 'Repuestos' }))).toBe(
      'Pausada: Repuestos'
    );
  });

  it('counts the stages done', () => {
    expect(describeProgress(job())).toBe('1 de 3 etapas');
  });

  it('flags a repair whose current stage is past its day', () => {
    expect(isRepairLate(job(), '2026-10-23')).toBe(true);
    expect(isRepairLate(job(), '2026-10-19')).toBe(false);
  });

  it('narrows by late and outside', () => {
    const filters = { isLateOnly: true, isOutsideOnly: true };
    expect(matchesQuickFilters(job(), filters, '2026-10-23')).toBe(true);
    expect(matchesQuickFilters(job(), filters, '2026-10-19')).toBe(false);
    expect(
      matchesQuickFilters(job({ currentStageId: 's1' }), { ...filters, isLateOnly: false }, '')
    ).toBe(false);
  });

  it('paints the header bar by stage', () => {
    const [done, current, skipped] = job().stages;
    expect(done && stageBarStateOf(done, 's2')).toBe('done');
    expect(current && stageBarStateOf(current, 's2')).toBe('current');
    expect(skipped && stageBarStateOf(skipped, 's2')).toBe('skipped');
    expect(current && stageBarStateOf(current, null)).toBe('upcoming');
  });
});
