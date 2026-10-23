import { describe, expect, it } from 'vitest';

import { reconcileDetailsForm, type OrderDetailsFormData } from './order-details';

const form = (overrides: Partial<OrderDetailsFormData> = {}): OrderDetailsFormData => ({
  odometerIn: '',
  complaint: '',
  diagnosis: '',
  notes: '',
  tax: '',
  ...overrides,
});

describe('reconcileDetailsForm', () => {
  it('takes the new version of everything the person has not touched', () => {
    const baseline = form({ complaint: 'Ruido' });
    const incoming = form({ complaint: 'Ruido', notes: 'Lo cargó otra persona' });

    expect(reconcileDetailsForm(baseline, baseline, incoming)).toEqual(incoming);
  });

  it('keeps what the person typed while the save was in flight', () => {
    const baseline = form({ diagnosis: 'Pastillas' });
    const current = form({ diagnosis: 'Pastillas y discos' });
    const incoming = form({ diagnosis: 'Pastillas' });

    expect(reconcileDetailsForm(current, baseline, incoming).diagnosis).toBe('Pastillas y discos');
  });

  it('keeps a typed field and still refreshes the others', () => {
    const baseline = form();
    const current = form({ complaint: 'Pierde aceite' });
    const incoming = form({ tax: '10' });

    expect(reconcileDetailsForm(current, baseline, incoming)).toEqual(
      form({ complaint: 'Pierde aceite', tax: '10' })
    );
  });

  it('starts from the incoming version when there was no form yet', () => {
    const incoming = form({ notes: 'x' });
    expect(reconcileDetailsForm(null, null, incoming)).toEqual(incoming);
  });
});
