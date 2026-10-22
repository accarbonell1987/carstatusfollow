import { describe, expect, it } from 'vitest';

import { cleanSummaryAnswer, historyFingerprint } from './vehicle-summary.js';

describe('historyFingerprint', () => {
  it('ignores the date line, so a summary stays current from one day to the next', () => {
    const history = 'Vehicle: Toyota Corolla.\n\nVisits, newest first:\n- 2026-03-12: Service';

    expect(historyFingerprint(`Today: 2026-10-22.\n\n${history}`)).toBe(
      historyFingerprint(`Today: 2026-10-23.\n\n${history}`)
    );
    expect(historyFingerprint(`Today: 2026-10-22.\n\n${history}`)).not.toBe(
      historyFingerprint(`Today: 2026-10-22.\n\n${history}\n- 2026-10-01: Alineación`)
    );
  });
});

describe('cleanSummaryAnswer', () => {
  it('trims the text and keeps up to four real alerts', () => {
    expect(
      cleanSummaryAnswer({ summary: ' Todo bien. ', alerts: [' a ', '', 'b', 'c', 'd', 'e'] })
    ).toEqual({ text: 'Todo bien.', alerts: ['a', 'b', 'c', 'd'] });
  });
});
