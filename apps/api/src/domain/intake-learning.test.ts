import { describe, expect, it } from 'vitest';

import type { IntakeProposal } from './intake-draft.js';
import {
  compareReception,
  renderLearnedExamples,
  summarizeUsage,
  type ConfirmedReception,
  type DraftUsageRow,
} from './intake-learning.js';

const proposal = (changes: Partial<IntakeProposal> = {}): IntakeProposal => ({
  vehicle: { id: 'vehicle-1', make: 'Toyota', model: 'Hilux', plate: 'AB123CD' },
  vehicleHint: null,
  odometer: 152000,
  complaint: 'Cambio de aceite',
  notes: null,
  intake: {
    fuelLevel: 'half',
    priorDamage: null,
    belongings: null,
    warningLights: ['oil'],
    observations: null,
  },
  items: [
    {
      kind: 'labor',
      serviceTypeId: 'service-1',
      partId: null,
      description: 'Cambio de aceite',
      quantity: 1,
      unitPrice: 50000,
    },
  ],
  repairTemplate: null,
  questions: [],
  inferredFields: [],
  ...changes,
});

const confirmed = (changes: Partial<ConfirmedReception> = {}): ConfirmedReception => ({
  vehicleId: 'vehicle-1',
  odometer: 152000,
  complaint: 'cambio de  aceite ',
  intake: {
    fuelLevel: 'half',
    priorDamage: null,
    belongings: null,
    warningLights: ['oil'],
    observations: null,
  },
  items: [
    {
      kind: 'labor',
      serviceTypeId: 'service-1',
      partId: null,
      description: 'Cambio de aceite',
      quantity: 1,
    },
  ],
  ...changes,
});

describe('compareReception', () => {
  it('sees nothing changed when only case and spacing differ', () => {
    expect(compareReception(proposal(), confirmed())).toEqual([]);
  });

  it('lists every field the person changed or filled', () => {
    const corrections = compareReception(
      proposal({ odometer: null }),
      confirmed({
        vehicleId: 'vehicle-2',
        odometer: 152500,
        items: [
          {
            kind: 'part',
            serviceTypeId: null,
            partId: 'part-1',
            description: 'Filtro',
            quantity: 1,
          },
        ],
        intake: {
          fuelLevel: 'full',
          priorDamage: 'Raspón',
          belongings: null,
          warningLights: [],
          observations: null,
        },
      })
    );

    expect(corrections).toEqual([
      'vehicle',
      'odometer',
      'items',
      'fuelLevel',
      'warningLights',
      'priorDamage',
    ]);
  });

  it('does not count picking a vehicle the assistant did not find', () => {
    expect(compareReception(proposal({ vehicle: null }), confirmed())).toEqual([]);
  });
});

describe('renderLearnedExamples', () => {
  it('is empty without confirmed receptions', () => {
    expect(renderLearnedExamples([])).toBeNull();
  });

  it('shows what was said, proposed, changed and kept, oldest first', () => {
    const text = renderLearnedExamples([
      {
        text: 'Segunda',
        transcript: null,
        photoCount: 0,
        proposal: proposal(),
        confirmed: confirmed(),
        corrections: [],
      },
      {
        text: 'Primera',
        transcript: 'Dictado',
        photoCount: 2,
        proposal: proposal(),
        confirmed: confirmed({ odometer: 153000 }),
        corrections: ['odometer'],
      },
    ]);

    expect(text).toContain('<confirmed_receptions>');
    expect(text).toContain('The front desk said (with 2 photos):\nDictado\n\nPrimera');
    expect(text).toContain('They changed: odometer');
    expect(text).toContain('Cambio de aceite x1 [service-1]');
    expect(text?.indexOf('Primera')).toBeLessThan(text?.indexOf('Segunda') ?? 0);
    expect(text).not.toContain('50000');
  });
});

describe('summarizeUsage', () => {
  const row = (changes: Partial<DraftUsageRow> = {}): DraftUsageRow => ({
    createdAt: new Date('2026-10-20T10:00:00Z'),
    usedAt: new Date('2026-10-20T10:02:00Z'),
    hasVoice: false,
    photoCount: 0,
    settled: true,
    corrections: [],
    model: 'claude-opus-5-5',
    inputTokens: 1000,
    outputTokens: 200,
    cacheReadTokens: 800,
    ...changes,
  });

  it('counts receptions, corrections and tokens', () => {
    const since = new Date('2026-09-22T00:00:00Z');
    const usage = summarizeUsage(
      [
        row({ corrections: ['items', 'odometer'], hasVoice: true }),
        row({ corrections: ['items'], photoCount: 3 }),
        row({ usedAt: new Date('2026-10-20T10:06:00Z') }),
        row({ usedAt: null, settled: false, model: 'gpt-5.6-luna-2026-09-01' }),
      ],
      since
    );

    expect(usage).toMatchObject({
      since,
      drafts: 4,
      opened: 3,
      withVoice: 1,
      withPhotos: 1,
      reviewed: 3,
      unchanged: 1,
      corrections: [
        { field: 'items', count: 2 },
        { field: 'odometer', count: 1 },
      ],
      medianSecondsToOrder: 120,
      byTask: [
        {
          task: 'reception',
          provider: 'claude',
          model: 'claude-opus-5-5',
          runs: 3,
          tokens: { input: 3000, output: 600, cacheRead: 2400 },
        },
        {
          task: 'reception',
          provider: 'openai',
          model: 'gpt-5.6-luna-2026-09-01',
          runs: 1,
          tokens: { input: 1000, output: 200, cacheRead: 800 },
        },
      ],
      tokens: { input: 4000, output: 800, cacheRead: 3200 },
    });
  });

  it('has no median without opened drafts', () => {
    expect(summarizeUsage([], new Date()).medianSecondsToOrder).toBeNull();
  });
});
