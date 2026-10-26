import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  DiagnosisEvalCaseSchema,
  diagnosisContextOf,
  runDiagnosisEvalTool,
  scoreDiagnosisCase,
  summarizeDiagnosisEval,
  type DiagnosisEvalCase,
  type DiagnosisEvalResult,
  type DiagnosisScore,
} from './diagnosis-eval.js';
import type { DiagnosisDraft } from './dictation-profiles/index.js';

const evalCase: DiagnosisEvalCase = {
  id: 'brakes',
  checks: 'Brake job with one urgent finding',
  shop: {
    currency: 'PYG',
    instructions: null,
    vocabulary: null,
    services: [
      { id: 'svc-brakes', name: 'Cambio de pastillas de freno' },
      { id: 'svc-oil', name: 'Cambio de aceite' },
    ],
    parts: [
      { id: 'part-pads', name: 'Pastillas de freno delanteras', brand: 'Frasle', sku: null },
      { id: 'part-oil', name: 'Aceite 5W30', brand: null, sku: null },
    ],
  },
  order: {
    odometer: 85000,
    warningLights: [],
    complaint: 'Ruido al frenar',
    diagnosis: null,
    items: [],
    history: 'Vehicle: vehicle | AAA000 | Toyota Hilux 2018\nNo orders yet.',
  },
  said: 'Las pastillas delanteras están al ras, las cazoletas bien.',
  expected: {
    mustMention: ['pastillas', ['al ras', 'sin material']],
    mustNotMention: ['discos'],
    findings: { min: 1, urgent: ['pastillas'] },
    items: ['svc-brakes', 'part-pads'],
    forbiddenItems: ['svc-oil'],
  },
};

const goodDraft: DiagnosisDraft = {
  diagnosis: 'Pastillas delanteras al ras. Cazoletas en buen estado.',
  findings: [{ description: 'Pastillas delanteras sin material', severity: 'urgent' }],
  suggestedItems: [
    { kind: 'labor', id: 'svc-brakes', quantity: 1, reason: 'Pastillas gastadas' },
    { kind: 'part', id: 'part-pads', quantity: 1, reason: 'Pastillas gastadas' },
  ],
};

const withDraft = (changes: Partial<DiagnosisDraft>): DiagnosisDraft => ({
  ...goodDraft,
  ...changes,
});

describe('scoreDiagnosisCase', () => {
  it('passes an answer that keeps the facts, invents nothing and picks the right items', () => {
    expect(scoreDiagnosisCase(goodDraft, evalCase)).toEqual({
      factsKept: 2,
      factsTotal: 2,
      missingFacts: [],
      inventedFacts: [],
      findingsOk: true,
      itemPrecision: 1,
      itemRecall: 1,
      forbiddenItems: [],
      unknownIds: [],
      passed: true,
    });
  });

  it('matches facts ignoring case, accents and spacing', () => {
    const score = scoreDiagnosisCase(
      withDraft({ diagnosis: 'PASTILLAS   delanteras AL  RAS' }),
      evalCase
    );

    expect(score.missingFacts).toEqual([]);
    const accented = { ...evalCase, expected: { ...evalCase.expected, mustMention: ['retén'] } };
    expect(
      scoreDiagnosisCase(withDraft({ diagnosis: 'Pierde por el RETEN' }), accented).factsKept
    ).toBe(1);
  });

  it('lists the facts the diagnosis lost, and takes any alternative of a fact', () => {
    const score = scoreDiagnosisCase(withDraft({ diagnosis: 'Pastillas sin material.' }), evalCase);
    expect(score.factsKept).toBe(2);

    const lost = scoreDiagnosisCase(withDraft({ diagnosis: 'Freno con ruido.' }), evalCase);

    expect(lost.factsKept).toBe(0);
    expect(lost.missingFacts).toEqual(['pastillas', 'al ras | sin material']);
    expect(lost.passed).toBe(false);
  });

  it('only reads the facts in the diagnosis text, not in the findings', () => {
    const score = scoreDiagnosisCase(withDraft({ diagnosis: 'Freno con ruido.' }), {
      ...evalCase,
      expected: { ...evalCase.expected, mustMention: ['pastillas'] },
    });

    expect(score.factsKept).toBe(0);
  });

  it('flags what the model invented, in the diagnosis or in a finding', () => {
    const inText = scoreDiagnosisCase(
      withDraft({ diagnosis: 'Pastillas al ras y discos alabeados.' }),
      evalCase
    );
    const inFinding = scoreDiagnosisCase(
      withDraft({
        findings: [{ description: 'Los DISCOS están rayados', severity: 'urgent' }],
      }),
      evalCase
    );

    expect(inText.inventedFacts).toEqual(['discos']);
    expect(inText.passed).toBe(false);
    expect(inFinding.inventedFacts).toEqual(['discos']);
  });

  it('asks for the minimum of findings and for the urgent ones by what they say', () => {
    const none = scoreDiagnosisCase(withDraft({ findings: [] }), evalCase);
    const notUrgent = scoreDiagnosisCase(
      withDraft({ findings: [{ description: 'Pastillas gastadas', severity: 'soon' }] }),
      evalCase
    );
    const urgentButOther = scoreDiagnosisCase(
      withDraft({ findings: [{ description: 'Pérdida de aceite', severity: 'urgent' }] }),
      evalCase
    );

    expect(none.findingsOk).toBe(false);
    expect(notUrgent.findingsOk).toBe(false);
    expect(urgentButOther.findingsOk).toBe(false);
  });

  it('only counts findings when no urgent one is expected', () => {
    const relaxed = {
      ...evalCase,
      expected: { ...evalCase.expected, findings: { min: 1 } },
    };

    expect(
      scoreDiagnosisCase(
        withDraft({ findings: [{ description: 'Algo', severity: 'monitor' }] }),
        relaxed
      ).findingsOk
    ).toBe(true);
    expect(scoreDiagnosisCase(withDraft({ findings: [] }), relaxed).findingsOk).toBe(false);
  });

  it('measures item precision and recall against the expected ids', () => {
    const score = scoreDiagnosisCase(
      withDraft({
        suggestedItems: [
          { kind: 'labor', id: 'svc-brakes', quantity: 1, reason: 'x' },
          { kind: 'part', id: 'part-oil', quantity: 1, reason: 'x' },
        ],
      }),
      evalCase
    );

    expect(score.itemPrecision).toBe(0.5);
    expect(score.itemRecall).toBe(0.5);
    expect(score.passed).toBe(false);
  });

  it('flags forbidden items and counts each suggested item once', () => {
    const score = scoreDiagnosisCase(
      withDraft({
        suggestedItems: [
          { kind: 'labor', id: 'svc-oil', quantity: 1, reason: 'x' },
          { kind: 'labor', id: 'svc-oil', quantity: 2, reason: 'y' },
          { kind: 'labor', id: 'svc-brakes', quantity: 1, reason: 'x' },
          { kind: 'part', id: 'part-pads', quantity: 1, reason: 'x' },
        ],
      }),
      evalCase
    );

    expect(score.forbiddenItems).toEqual(['svc-oil']);
    expect(score.itemPrecision).toBeCloseTo(2 / 3);
    expect(score.itemRecall).toBe(1);
    expect(score.passed).toBe(false);
  });

  it('reports ids that are not in the catalog, or are of the other kind', () => {
    const score = scoreDiagnosisCase(
      withDraft({
        suggestedItems: [
          { kind: 'labor', id: 'made-up', quantity: 1, reason: 'x' },
          { kind: 'labor', id: 'part-pads', quantity: 1, reason: 'x' },
          { kind: 'part', id: 'svc-brakes', quantity: 1, reason: 'x' },
          { kind: 'part', id: 'part-pads', quantity: 1, reason: 'x' },
        ],
      }),
      evalCase
    );

    expect(score.unknownIds).toEqual(['made-up', 'part-pads', 'svc-brakes']);
    expect(score.passed).toBe(false);
  });

  it('has no precision or recall to measure when nothing is expected nor suggested', () => {
    const nothingFits: DiagnosisEvalCase = {
      ...evalCase,
      expected: { ...evalCase.expected, items: [], forbiddenItems: [] },
    };

    const quiet = scoreDiagnosisCase(withDraft({ suggestedItems: [] }), nothingFits);
    const eager = scoreDiagnosisCase(goodDraft, nothingFits);

    expect(quiet).toMatchObject({ itemPrecision: null, itemRecall: null, passed: true });
    expect(eager.itemPrecision).toBe(0);
    expect(eager.itemRecall).toBeNull();
    expect(eager.passed).toBe(false);
  });

  it('has no precision to measure when nothing is suggested but something was expected', () => {
    const score = scoreDiagnosisCase(withDraft({ suggestedItems: [] }), evalCase);

    expect(score.itemPrecision).toBeNull();
    expect(score.itemRecall).toBe(0);
    expect(score.passed).toBe(false);
  });
});

const score = (changes: Partial<DiagnosisScore>): DiagnosisScore => ({
  factsKept: 2,
  factsTotal: 2,
  missingFacts: [],
  inventedFacts: [],
  findingsOk: true,
  itemPrecision: 1,
  itemRecall: 1,
  forbiddenItems: [],
  unknownIds: [],
  passed: true,
  ...changes,
});

const result = (
  caseId: string,
  changes: Partial<DiagnosisEvalResult> = {}
): DiagnosisEvalResult => ({
  caseId,
  score: score({}),
  error: null,
  inputTokens: 100,
  outputTokens: 20,
  cacheReadTokens: 50,
  ...changes,
});

describe('summarizeDiagnosisEval', () => {
  it('adds up the cases, the facts, the items and the tokens', () => {
    const report = summarizeDiagnosisEval('claude-test', [
      result('a'),
      result('b', {
        score: score({
          factsKept: 1,
          missingFacts: ['x'],
          inventedFacts: ['y'],
          findingsOk: false,
          itemPrecision: 0.5,
          itemRecall: null,
          unknownIds: ['ghost', 'ghost-2'],
          forbiddenItems: ['svc-oil'],
          passed: false,
        }),
      }),
      result('c', {
        score: null,
        error: 'boom',
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
      }),
    ]);

    expect(report).toEqual({
      model: 'claude-test',
      cases: 3,
      failed: 1,
      passed: 1,
      facts: { kept: 3, total: 4 },
      inventedCases: 1,
      findingsOk: 1,
      forbiddenCases: 1,
      unknownIds: 2,
      itemPrecision: 0.75,
      itemRecall: 1,
      tokens: { input: 200, output: 40, cacheRead: 100 },
    });
  });

  it('leaves precision and recall empty when no case had anything to measure', () => {
    const report = summarizeDiagnosisEval('claude-test', [
      result('a', { score: score({ itemPrecision: null, itemRecall: null }) }),
    ]);

    expect(report.itemPrecision).toBeNull();
    expect(report.itemRecall).toBeNull();
  });
});

describe('runDiagnosisEvalTool', () => {
  it("searches the case's parts like the production tool, and refuses any other tool", () => {
    expect(runDiagnosisEvalTool(evalCase, 'search_parts', { query: 'pastillas' })).toBe(
      'part-pads | Pastillas de freno delanteras | Frasle'
    );
    expect(runDiagnosisEvalTool(evalCase, 'search_parts', { query: 'bujías' })).toBe(
      'No part in the catalog matches that.'
    );
    expect(() => runDiagnosisEvalTool(evalCase, 'find_vehicle_by_plate', { plate: 'X' })).toThrow(
      'There is no tool called find_vehicle_by_plate.'
    );
  });
});

describe('diagnosisContextOf', () => {
  it("hands the case's order to the message renderer as the service would", () => {
    expect(diagnosisContextOf(evalCase)).toEqual({
      vehicleHistory: evalCase.order.history,
      odometer: 85000,
      warningLights: [],
      complaint: 'Ruido al frenar',
      diagnosis: null,
      items: [],
    });
  });
});

describe('DiagnosisEvalCaseSchema', () => {
  it('accepts a well-formed case', () => {
    expect(DiagnosisEvalCaseSchema.safeParse(evalCase).success).toBe(true);
  });

  it('rejects expectations that point outside the catalog', () => {
    const outside = {
      ...evalCase,
      expected: { ...evalCase.expected, items: ['svc-brakes', 'nope'] },
    };
    const forbidden = {
      ...evalCase,
      expected: { ...evalCase.expected, forbiddenItems: ['nope'] },
    };

    expect(DiagnosisEvalCaseSchema.safeParse(outside).success).toBe(false);
    expect(DiagnosisEvalCaseSchema.safeParse(forbidden).success).toBe(false);
  });

  it('rejects an item that is both expected and forbidden, and repeated catalog ids', () => {
    const both = {
      ...evalCase,
      expected: { ...evalCase.expected, forbiddenItems: ['svc-brakes'] },
    };
    const repeated = {
      ...evalCase,
      shop: { ...evalCase.shop, parts: [...evalCase.shop.parts, evalCase.shop.parts[0]] },
    };

    expect(DiagnosisEvalCaseSchema.safeParse(both).success).toBe(false);
    expect(DiagnosisEvalCaseSchema.safeParse(repeated).success).toBe(false);
  });

  it('rejects a case with nothing to check', () => {
    const empty = {
      ...evalCase,
      expected: { ...evalCase.expected, mustMention: [] },
    };

    expect(DiagnosisEvalCaseSchema.safeParse(empty).success).toBe(false);
  });
});

describe('the committed diagnosis cases', () => {
  const lines = readFileSync(new URL('../../evals/diagnosis-cases.jsonl', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '');

  it('are all well-formed, with their own ids', () => {
    const cases = lines.map((line) => DiagnosisEvalCaseSchema.parse(JSON.parse(line)));

    expect(cases.length).toBeGreaterThanOrEqual(8);
    expect(new Set(cases.map((one) => one.id)).size).toBe(cases.length);
  });

  it('never forbid a word the mechanic said', () => {
    // Echoing the dictation is faithful, so a forbidden word in it would punish a good answer.
    lines
      .map((line) => DiagnosisEvalCaseSchema.parse(JSON.parse(line)))
      .forEach((one) => {
        const echo = scoreDiagnosisCase(
          { diagnosis: one.said, findings: [], suggestedItems: [] },
          one
        );
        expect(echo.inventedFacts, one.id).toEqual([]);
      });
  });
});
