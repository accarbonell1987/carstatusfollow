import { describe, expect, it } from 'vitest';

import { applyNomenclators, DEFAULT_NOMENCLATOR_TEXTS } from './nomenclators';

describe('applyNomenclators', () => {
  it("puts the table's texts over the defaults", () => {
    const texts = applyNomenclators(DEFAULT_NOMENCLATOR_TEXTS, [
      { group: 'ORD', entries: [{ value: 'REC', code: 'received', text: 'INGRESADA' }] },
    ]);

    expect(texts.ORD.received).toBe('INGRESADA');
    expect(texts.ORD.cancelled).toBe('CANCELADA');
    expect(DEFAULT_NOMENCLATOR_TEXTS.ORD.received).toBe('RECIBIDA');
  });

  it('leaves out groups and states the screens do not know', () => {
    const texts = applyNomenclators(DEFAULT_NOMENCLATOR_TEXTS, [
      { group: 'XYZ', entries: [{ value: 'ABC', code: 'whatever', text: 'NADA' }] },
      { group: 'VEN', entries: [{ value: 'NEW', code: 'brand_new', text: 'NUEVO' }] },
    ]);

    expect(texts).toEqual(DEFAULT_NOMENCLATOR_TEXTS);
  });
});
