import { describe, expect, it } from 'vitest';

import {
  buildDiagnosisApplication,
  formatDiagnosisWithFindings,
  MAX_DIAGNOSIS_LENGTH,
  severityLabels,
} from './diagnosis-suggestion';

import type { DiagnosisSuggestedItem } from '@/types/entities';

const item = (overrides: Partial<DiagnosisSuggestedItem> = {}): DiagnosisSuggestedItem => ({
  kind: 'part',
  serviceTypeId: null,
  partId: 'part-1',
  description: 'Pastillas de freno',
  quantity: 1,
  unitPrice: 120000,
  reason: 'Pastillas al límite',
  ...overrides,
});

const findings = [
  { description: 'Pastillas al límite', severity: 'urgent' as const },
  { description: 'Aceite sucio', severity: 'monitor' as const },
];

describe('severityLabels', () => {
  it('names each severity the way the shop says it', () => {
    expect(severityLabels).toEqual({ urgent: 'Urgente', soon: 'Pronto', monitor: 'Vigilar' });
  });
});

describe('formatDiagnosisWithFindings', () => {
  it('lists the findings under the text, most urgent first', () => {
    expect(
      formatDiagnosisWithFindings('Frenos desgastados.', [
        { description: 'Aceite sucio', severity: 'monitor' },
        { description: 'Pastillas al límite', severity: 'urgent' },
      ])
    ).toBe(
      'Frenos desgastados.\n\nHallazgos:\n- Urgente: Pastillas al límite\n- Vigilar: Aceite sucio'
    );
  });

  it('keeps the order of findings that share a severity', () => {
    expect(
      formatDiagnosisWithFindings('Texto', [
        { description: 'B', severity: 'soon' },
        { description: 'A', severity: 'soon' },
      ])
    ).toBe('Texto\n\nHallazgos:\n- Pronto: B\n- Pronto: A');
  });

  it('is only the text when there are no findings', () => {
    expect(formatDiagnosisWithFindings('  Frenos desgastados.  ', [])).toBe('Frenos desgastados.');
  });

  it('is only the list when the text is empty', () => {
    expect(formatDiagnosisWithFindings('   ', findings)).toBe(
      'Hallazgos:\n- Urgente: Pastillas al límite\n- Vigilar: Aceite sucio'
    );
  });
});

describe('buildDiagnosisApplication', () => {
  const base = {
    diagnosis: 'Frenos desgastados.',
    findings,
    includeFindings: true,
    items: [
      item(),
      item({ kind: 'labor', partId: null, serviceTypeId: 'svc-1', description: 'Cambio' }),
    ],
    selected: [0, 1],
  };

  it('appends the findings to the text when the person keeps them', () => {
    expect(buildDiagnosisApplication(base).diagnosis).toContain('Hallazgos:');
  });

  it('leaves the text as edited when the person drops the findings', () => {
    expect(buildDiagnosisApplication({ ...base, includeFindings: false }).diagnosis).toBe(
      'Frenos desgastados.'
    );
  });

  it('turns only the checked items into items of the order, with the catalog price', () => {
    expect(buildDiagnosisApplication({ ...base, selected: [1] }).items).toEqual([
      {
        kind: 'labor',
        serviceTypeId: 'svc-1',
        partId: null,
        description: 'Cambio',
        quantity: 1,
        unitPrice: 120000,
      },
    ]);
  });

  it('adds nothing when no item is checked', () => {
    expect(buildDiagnosisApplication({ ...base, selected: [] }).items).toEqual([]);
  });

  it('says when the result no longer fits what the order takes', () => {
    const long = 'a'.repeat(MAX_DIAGNOSIS_LENGTH);
    expect(buildDiagnosisApplication({ ...base, diagnosis: long }).isTooLong).toBe(true);
    expect(buildDiagnosisApplication({ ...base, diagnosis: 'corto' }).isTooLong).toBe(false);
  });
});
