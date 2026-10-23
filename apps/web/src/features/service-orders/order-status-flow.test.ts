import { describe, expect, it } from 'vitest';

import { splitStatusActions } from './order-status-flow';

describe('splitStatusActions', () => {
  it('takes the first non-destructive step as the primary one and leaves the rest as secondary', () => {
    const { primary, secondary } = splitStatusActions('in_progress');
    expect(primary?.status).toBe('finished');
    expect(secondary.map((action) => action.status)).toEqual(['waiting_parts', 'cancelled']);
  });

  it('has no primary action once the order is closed', () => {
    expect(splitStatusActions('delivered')).toEqual({ primary: null, secondary: [] });
    expect(splitStatusActions('cancelled')).toEqual({ primary: null, secondary: [] });
  });

  it('keeps "Reabrir" secondary on a finished order', () => {
    const { primary, secondary } = splitStatusActions('finished');
    expect(primary?.status).toBe('delivered');
    expect(secondary.map((action) => action.label)).toEqual(['Reabrir']);
  });
});
