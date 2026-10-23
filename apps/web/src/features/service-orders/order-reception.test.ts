import { describe, expect, it } from 'vitest';

import { isReceptionCompact } from './order-reception';

describe('isReceptionCompact', () => {
  it('opens the editor while nothing was written down', () => {
    expect(isReceptionCompact('received', false)).toBe(false);
    expect(isReceptionCompact('in_progress', false)).toBe(false);
  });

  it('shows the summary when there is a record or the vehicle already left', () => {
    expect(isReceptionCompact('received', true)).toBe(true);
    expect(isReceptionCompact('in_progress', true)).toBe(true);
    expect(isReceptionCompact('delivered', false)).toBe(true);
  });
});
