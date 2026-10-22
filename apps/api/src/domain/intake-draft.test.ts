import { describe, expect, it } from 'vitest';

import { resolveProposal, type AgentDraft, type ProposalLookups } from './intake-draft.js';

const draft = (changes: Partial<AgentDraft> = {}): AgentDraft => ({
  vehicle: { vehicleId: null, plate: null, make: null, model: null, year: null, type: null },
  odometer: null,
  complaint: null,
  notes: null,
  intake: {
    fuelLevel: null,
    priorDamage: null,
    belongings: null,
    warningLights: [],
    observations: null,
  },
  items: [],
  repairTemplateId: null,
  questions: [],
  inferredFields: [],
  ...changes,
});

const lookups = (changes: Partial<ProposalLookups> = {}): ProposalLookups => ({
  vehicle: null,
  serviceTypes: new Map(),
  parts: new Map(),
  templates: new Map(),
  ...changes,
});

describe('resolveProposal', () => {
  it('drops a template that is not the shop’s and fields the web cannot mark', () => {
    const proposal = resolveProposal(
      draft({ repairTemplateId: 'elsewhere', inferredFields: ['odometer', 'price'] }),
      lookups()
    );

    expect(proposal.repairTemplate).toBeNull();
    expect(proposal.inferredFields).toEqual(['odometer']);
  });

  it('cleans what the model wrote', () => {
    const proposal = resolveProposal(
      draft({
        odometer: -3,
        complaint: '  ',
        items: [
          { kind: 'labor', catalogId: null, description: '  ', quantity: 1 },
          { kind: 'labor', catalogId: null, description: 'Alineación', quantity: 0 },
        ],
        questions: [' ¿Qué km tiene? ', ''],
      }),
      lookups()
    );

    expect(proposal).toMatchObject({
      odometer: null,
      complaint: null,
      items: [{ description: 'Alineación', quantity: 1, unitPrice: null }],
      questions: ['¿Qué km tiene?'],
    });
  });

  it('leaves out the vehicle hint when the vehicle is known or nothing was read', () => {
    const vehicle = {
      id: 'v-1',
      make: 'Toyota',
      model: 'Hilux',
      plate: 'AB123CD',
    } as ProposalLookups['vehicle'];

    const known = resolveProposal(
      draft({ vehicle: { ...draft().vehicle, plate: 'AB123CD' } }),
      lookups({ vehicle })
    );
    const unknown = resolveProposal(draft(), lookups());

    expect(known.vehicleHint).toBeNull();
    expect(known.vehicle).toEqual({ id: 'v-1', make: 'Toyota', model: 'Hilux', plate: 'AB123CD' });
    expect(unknown.vehicleHint).toBeNull();
  });
});
