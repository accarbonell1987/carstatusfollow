import { describe, expect, it } from 'vitest';

import { DEFAULT_NOMENCLATORS, groupNomenclators, missingNomenclators } from './nomenclator.js';

describe('nomenclators', () => {
  it('gives every group and value three uppercase letters, unique within the group', () => {
    const keys = DEFAULT_NOMENCLATORS.map((entry) => `${entry.group}/${entry.value}`);
    const codes = DEFAULT_NOMENCLATORS.map((entry) => `${entry.group}/${entry.code}`);

    DEFAULT_NOMENCLATORS.forEach((entry) => {
      expect(entry.group).toMatch(/^[A-Z]{3}$/);
      expect(entry.value).toMatch(/^[A-Z]{3}$/);
      expect(entry.text).toBe(entry.text.toLocaleUpperCase('es'));
    });
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('adds only what the table lacks', () => {
    const missing = missingNomenclators([
      { group: 'ORD', code: 'received' },
      { group: 'ORD', code: 'cancelled' },
    ]);

    expect(missing).toHaveLength(DEFAULT_NOMENCLATORS.length - 2);
    expect(missing.some((entry) => entry.group === 'ORD' && entry.code === 'received')).toBe(false);
  });

  it('groups the rows by group code, each in its order', () => {
    const groups = groupNomenclators([
      { group: 'VEN', value: 'PRO', code: 'due', text: 'PRÓXIMO', position: 1 },
      { group: 'ORD', value: 'REC', code: 'received', text: 'RECIBIDA', position: 0 },
      { group: 'VEN', value: 'VEN', code: 'overdue', text: 'VENCIDO', position: 0 },
    ]);

    expect(groups).toEqual([
      { group: 'ORD', entries: [{ value: 'REC', code: 'received', text: 'RECIBIDA' }] },
      {
        group: 'VEN',
        entries: [
          { value: 'VEN', code: 'overdue', text: 'VENCIDO' },
          { value: 'PRO', code: 'due', text: 'PRÓXIMO' },
        ],
      },
    ]);
  });
});
