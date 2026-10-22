import { describe, expect, it } from 'vitest';

import { isNoticeStatus, noticeStatuses } from './customer-notices';

describe('isNoticeStatus', () => {
  it('takes the statuses an email can tell about, and not the ones said at the counter', () => {
    expect(noticeStatuses.every(isNoticeStatus)).toBe(true);
    expect(isNoticeStatus('delivered')).toBe(false);
    expect(isNoticeStatus('cancelled')).toBe(false);
  });
});
