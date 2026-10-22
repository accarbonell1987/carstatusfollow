import { describe, expect, it } from 'vitest';

import type { AgentDraft } from './intake-draft.js';
import {
  anonymizeReception,
  anonymizeText,
  EVAL_PLATE,
  EVAL_VEHICLE_ID,
  runEvalTool,
  scoreCase,
  summarizeEval,
  type EvalCase,
} from './intake-eval.js';

const identity = { plate: 'AB123CD', customerName: 'Ángel Benítez' };

describe('anonymizeText', () => {
  it('removes the plate, the name, phones and emails', () => {
    const text = anonymizeText(
      'Hilux de Ángel, ab 123-cd. Benítez llama al 0981 123 456 o angel@mail.com. Tiene 152000 km.',
      identity
    );

    expect(text).toBe(
      `Hilux de [cliente], ${EVAL_PLATE}. [cliente] llama al [teléfono] o [email]. Tiene 152000 km.`
    );
  });

  it('leaves other words alone', () => {
    expect(anonymizeText('Ángeles trajo la Hilux', identity)).toBe('Ángeles trajo la Hilux');
    expect(anonymizeText(null, identity)).toBeNull();
  });
});

const evalCase: EvalCase = {
  id: 'c1',
  said: 'Service',
  vehicle: {
    make: 'Toyota',
    model: 'Hilux',
    year: 2018,
    type: 'truck',
    usageUnit: 'km',
  },
  shop: {
    currency: 'PYG',
    instructions: null,
    vocabulary: null,
    services: [{ id: 'service-1', name: 'Cambio de aceite' }],
    parts: [],
  },
  expected: anonymizeReception(
    {
      vehicleId: 'real-id',
      odometer: 152000,
      complaint: 'Service para Ángel',
      intake: {
        fuelLevel: null,
        priorDamage: null,
        belongings: null,
        warningLights: [],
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
    },
    identity
  ),
};

const answer = (changes: Partial<AgentDraft> = {}): AgentDraft => ({
  vehicle: {
    vehicleId: EVAL_VEHICLE_ID,
    plate: EVAL_PLATE,
    make: null,
    model: null,
    year: null,
    type: null,
  },
  odometer: 152000,
  complaint: 'Service para [cliente]',
  notes: null,
  intake: {
    fuelLevel: null,
    priorDamage: null,
    belongings: null,
    warningLights: [],
    observations: null,
  },
  items: [{ kind: 'labor', catalogId: 'service-1', description: 'Aceite', quantity: 1 }],
  repairTemplateId: null,
  questions: [],
  inferredFields: [],
  ...changes,
});

describe('scoreCase', () => {
  it('finds nothing to change in an answer like the confirmed reception', () => {
    expect(evalCase.expected.vehicleId).toBe(EVAL_VEHICLE_ID);
    expect(scoreCase(answer(), evalCase)).toEqual([]);
  });

  it('counts what the person would have changed', () => {
    const corrections = scoreCase(
      answer({
        vehicle: { ...answer().vehicle, vehicleId: 'another' },
        odometer: 15200,
        items: [{ kind: 'labor', catalogId: 'not-in-catalog', description: 'Aceite', quantity: 1 }],
      }),
      evalCase
    );

    expect(corrections).toEqual(['odometer', 'items']);
  });
});

describe('summarizeEval', () => {
  it('adds up the cases', () => {
    const report = summarizeEval('claude-opus-5-5', [
      {
        caseId: 'c1',
        corrections: [],
        error: null,
        inputTokens: 10,
        outputTokens: 5,
        cacheReadTokens: 1,
      },
      {
        caseId: 'c2',
        corrections: ['items'],
        error: null,
        inputTokens: 10,
        outputTokens: 5,
        cacheReadTokens: 1,
      },
      {
        caseId: 'c3',
        corrections: null,
        error: 'timeout',
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
      },
    ]);

    expect(report).toEqual({
      model: 'claude-opus-5-5',
      cases: 3,
      failed: 1,
      unchanged: 1,
      fields: [{ field: 'items', wrong: 1 }],
      tokens: { input: 20, output: 10, cacheRead: 2 },
    });
  });
});

describe('runEvalTool', () => {
  it('finds only the case vehicle, by its placeholder plate', () => {
    expect(runEvalTool(evalCase, 'find_vehicle_by_plate', { plate: 'aaa 000' })).toContain(
      `${EVAL_VEHICLE_ID} | ${EVAL_PLATE} | Toyota Hilux 2018`
    );
    expect(runEvalTool(evalCase, 'find_vehicle_by_plate', { plate: 'XYZ' })).toContain(
      'No vehicle'
    );
  });

  it("searches the case's parts and refuses unknown tools", () => {
    const withParts: EvalCase = {
      ...evalCase,
      shop: {
        ...evalCase.shop,
        parts: [{ id: 'part-1', name: 'Filtro de aceite', brand: 'Mann', sku: 'W712' }],
      },
    };

    expect(runEvalTool(withParts, 'search_parts', { query: 'filtro' })).toBe(
      'part-1 | Filtro de aceite | Mann | W712'
    );
    expect(runEvalTool(withParts, 'search_parts', { query: 'pastillas' })).toContain('No part');
    expect(() => runEvalTool(withParts, 'write_order', {})).toThrow();
  });
});
