import { describe, expect, it } from 'vitest';

import {
  daysInShop,
  describeStagePosition,
  formatCalendarDate,
  isStageLate,
  todayCalendarDate,
  toStageLinks,
} from './repairs';

import type { RepairJob, RepairStage } from '@/types/entities';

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

describe('formatCalendarDate', () => {
  it('reads the day without shifting it by time zone', () => {
    expect(formatCalendarDate('2026-10-30')).toMatch(/^30 oct/);
  });
});

describe('todayCalendarDate', () => {
  it('gives a calendar day', () => {
    expect(todayCalendarDate(new Date())).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('daysInShop', () => {
  it('counts the first day as one', () => {
    const start = '2026-10-01T10:00:00.000Z';
    expect(daysInShop(start, new Date('2026-10-01T18:00:00.000Z'))).toBe(1);
    expect(daysInShop(start, new Date('2026-10-04T10:00:00.000Z'))).toBe(4);
  });
});

describe('isStageLate', () => {
  it('is late only while still ahead and past its day', () => {
    const today = '2026-10-16';
    expect(isStageLate(stage('a', { estimatedEndDate: '2026-10-15' }), today)).toBe(true);
    expect(isStageLate(stage('a', { estimatedEndDate: '2026-10-16' }), today)).toBe(false);
    expect(isStageLate(stage('a', { estimatedEndDate: '2026-10-15', state: 'done' }), today)).toBe(
      false
    );
    expect(isStageLate(stage('a'), today)).toBe(false);
  });
});

describe('toStageLinks', () => {
  it('keys every linked order by id with its place in the repair', () => {
    const job = {
      id: 'job-1',
      number: 4,
      title: 'Motor',
      stages: [
        stage('a'),
        stage('b', {
          order: {
            id: 'order-1',
            number: 9,
            status: 'in_progress',
            total: 0,
            laborTotal: 0,
            partsTotal: 0,
            openedAt: '2026-10-02T00:00:00.000Z',
            finishedAt: null,
          },
        }),
      ],
    } as RepairJob;
    const links = toStageLinks([job]);
    expect(links.size).toBe(1);
    expect(links.get('order-1')).toEqual({
      repairJobId: 'job-1',
      repairJobNumber: 4,
      repairJobTitle: 'Motor',
      stageTitle: 'Etapa b',
      position: 'Etapa 2 de 2',
    });
    expect(describeStagePosition(job, 'a')).toBe('Etapa 1 de 2');
  });
});
