import { describe, expect, it } from 'vitest';

import { AGENT_DRAFT_JSON_SCHEMA } from './intake-draft.js';
import { INTAKE_BASE_PROMPT, INTAKE_TOOLS, renderShopPrompt } from './intake-prompt.js';

const service = {
  id: 'st-1',
  name: 'Cambio de aceite',
  description: null,
  defaultLaborPrice: 50000,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('the reception prompt', () => {
  it('never shows prices to the model, so it cannot quote them', () => {
    const prompt = renderShopPrompt({
      shopName: 'Taller Uno',
      currency: 'PYG',
      serviceTypes: [service],
      templates: [],
      instructions: null,
      vocabulary: null,
    });

    expect(prompt).toContain('st-1 | Cambio de aceite');
    expect(prompt).not.toContain('50000');
    expect(INTAKE_BASE_PROMPT).toContain('Never write prices');
  });

  it('tells the model to respect what the front desk already typed', () => {
    expect(INTAKE_BASE_PROMPT).toContain('<form_state>');
    expect(INTAKE_BASE_PROMPT).toContain('clearly corrects');
  });

  it('tells the model to treat the answers as facts and not ask again', () => {
    expect(INTAKE_BASE_PROMPT).toContain('<answers>');
    expect(INTAKE_BASE_PROMPT).toContain('do not ask those questions again');
  });

  it("adds the owner's instructions and vocabulary only when there are some", () => {
    const base = {
      shopName: 'Taller Uno',
      currency: 'PYG',
      serviceTypes: [],
      templates: [],
    };

    const plain = renderShopPrompt({ ...base, instructions: null, vocabulary: null });
    const custom = renderShopPrompt({
      ...base,
      instructions: 'Sumá revisión de frenos en cada service.',
      vocabulary: 'Chapería: carrocería',
    });

    expect(plain).not.toContain('owner_instructions');
    expect(custom).toContain('<owner_instructions>\nSumá revisión de frenos');
    expect(custom).toContain('Chapería: carrocería');
  });

  it('offers only lookups, with schemas strict tools accept', () => {
    expect(INTAKE_TOOLS.map((tool) => tool.name)).toEqual([
      'find_vehicle_by_plate',
      'get_vehicle_history',
      'search_parts',
    ]);
    for (const tool of INTAKE_TOOLS) {
      expect(tool.input_schema.additionalProperties).toBe(false);
    }
  });

  it('asks for every field of the draft, as structured output requires', () => {
    const schema = AGENT_DRAFT_JSON_SCHEMA as { required: string[]; properties: object };
    expect(schema.required).toEqual(Object.keys(schema.properties));
  });
});
