import { describe, expect, it } from 'vitest';

import {
  describeRepairJob,
  matchesRepairStatus,
  type RepairJobRecord,
  type RepairStageOrder,
  type RepairStageRecord,
} from './repair-job.js';
import type { ServiceOrderStatus } from './service-order.js';

const order = (status: ServiceOrderStatus, extra: Partial<RepairStageOrder> = {}) => ({
  id: `order-${status}`,
  number: 1,
  status,
  total: 0,
  laborTotal: 0,
  partsTotal: 0,
  openedAt: new Date('2026-10-01T12:00:00Z'),
  finishedAt: null,
  ...extra,
});

const stage = (id: string, changes: Partial<RepairStageRecord> = {}): RepairStageRecord => ({
  id,
  position: 0,
  title: id,
  customerNote: null,
  isExternal: false,
  estimatedAmount: null,
  estimatedEndDate: null,
  isSkipped: false,
  order: null,
  ...changes,
});

const job = (
  stages: RepairStageRecord[],
  changes: Partial<RepairJobRecord> = {}
): RepairJobRecord => ({
  id: 'repair-1',
  number: 1,
  vehicle: { id: 'vehicle-1', make: 'Fiat', model: 'Cronos', plate: 'AB123CD' },
  customer: { id: 'customer-1', name: 'Ana', phone: null },
  title: 'Motor: cigüeñal fundido',
  summary: null,
  estimatedEndDate: null,
  areCostsVisible: true,
  holdReason: null,
  cancelledAt: null,
  startedAt: new Date('2026-10-01T12:00:00Z'),
  createdAt: new Date('2026-10-01T12:00:00Z'),
  updatedAt: new Date('2026-10-01T12:00:00Z'),
  stages,
  ...changes,
});

describe('describeRepairJob', () => {
  it('reads each stage state from its order', () => {
    const described = describeRepairJob(
      job([
        stage('planned'),
        stage('received', { order: order('received') }),
        stage('working', { order: order('in_progress') }),
        stage('waiting', { order: order('waiting_parts') }),
        stage('finished', { order: order('finished') }),
        stage('delivered', { order: order('delivered') }),
        stage('cancelled', { order: order('cancelled') }),
        stage('skipped', { isSkipped: true }),
      ])
    );

    expect(described.stages.map(({ id, state }) => [id, state])).toEqual([
      ['planned', 'pending'],
      ['received', 'pending'],
      ['working', 'in_progress'],
      ['waiting', 'waiting_parts'],
      ['finished', 'done'],
      ['delivered', 'done'],
      ['cancelled', 'skipped'],
      ['skipped', 'skipped'],
    ]);
  });

  it('counts progress over the stages that are not skipped', () => {
    const described = describeRepairJob(
      job([
        stage('one', { order: order('delivered') }),
        stage('two', { order: order('finished') }),
        stage('three', { order: order('waiting_parts') }),
        stage('four'),
        stage('five'),
        stage('six', { isSkipped: true }),
      ])
    );

    expect(described.progress).toEqual({ done: 2, total: 5, percent: 40 });
    expect(described.currentStageId).toBe('three');
    expect(described.status).toBe('active');
  });

  it('adds estimates of stages ahead and spending of orders not cancelled', () => {
    const described = describeRepairJob(
      job([
        stage('one', {
          estimatedAmount: 100,
          order: order('finished', { total: 121, laborTotal: 60, partsTotal: 40 }),
        }),
        stage('two', { estimatedAmount: 50.1, order: order('cancelled', { total: 999 }) }),
        stage('three', { estimatedAmount: 300.2 }),
      ])
    );

    expect(described.costs).toEqual({ estimated: 400.2, spent: 121, labor: 60, parts: 40 });
  });

  it('finishes when every stage is done or skipped, on the last closing date', () => {
    const described = describeRepairJob(
      job(
        [
          stage('one', {
            order: order('delivered', { finishedAt: new Date('2026-10-05T10:00:00Z') }),
          }),
          stage('two', {
            order: order('finished', { finishedAt: new Date('2026-10-09T10:00:00Z') }),
          }),
          stage('three', { isSkipped: true }),
        ],
        // A pause left behind does not keep a finished repair open.
        { holdReason: 'Esperando al seguro' }
      )
    );

    expect(described.status).toBe('finished');
    expect(described.currentStageId).toBeNull();
    expect(described.finishedAt).toEqual(new Date('2026-10-09T10:00:00Z'));
  });

  it('is on hold while paused and cancelled above all', () => {
    expect(describeRepairJob(job([stage('one')], { holdReason: 'Seguro' })).status).toBe('on_hold');
    expect(
      describeRepairJob(
        job([stage('one', { order: order('finished') })], { cancelledAt: new Date() })
      ).status
    ).toBe('cancelled');
  });
});

describe('matchesRepairStatus', () => {
  it('treats open as active or on hold', () => {
    expect(matchesRepairStatus('active', 'open')).toBe(true);
    expect(matchesRepairStatus('on_hold', 'open')).toBe(true);
    expect(matchesRepairStatus('finished', 'open')).toBe(false);
    expect(matchesRepairStatus('cancelled', 'cancelled')).toBe(true);
  });
});
