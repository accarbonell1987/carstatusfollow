import { afterEach, describe, expect, it, vi } from 'vitest';

const posthog = vi.hoisted(() => ({
  init: vi.fn(),
  identify: vi.fn(),
  register: vi.fn(),
  group: vi.fn(),
  capture: vi.fn(),
}));
vi.mock('posthog-js', () => ({ default: posthog }));

/** The key is read when the module loads, so each test loads it fresh. */
async function loadAnalytics(key: string) {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', key);
  vi.stubGlobal('window', {});
  return (await import('./analytics')).analytics;
}

const staff = { userId: 'user-1', shopId: 'shop-1', role: 'owner', modules: ['workshop'] };

describe('analytics', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('sends nothing while no PostHog key is configured', async () => {
    const analytics = await loadAnalytics('');

    analytics.identifyStaff(staff);
    analytics.track('whatsapp_opened');

    expect(posthog.init).not.toHaveBeenCalled();
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it('identifies staff by id and shop only, and starts once', async () => {
    const analytics = await loadAnalytics('phc_test');

    analytics.identifyStaff(staff);
    analytics.identifyStaff(staff);
    analytics.track('plan_upgrade_seen', { module: 'repairs' });

    expect(posthog.init).toHaveBeenCalledTimes(1);
    expect(posthog.init).toHaveBeenCalledWith(
      'phc_test',
      expect.objectContaining({ mask_all_text: true, disable_session_recording: true })
    );
    expect(posthog.identify).toHaveBeenCalledWith('user-1', { role: 'owner' });
    expect(posthog.register).toHaveBeenCalledWith({ app: 'staff', shop_id: 'shop-1' });
    expect(posthog.capture).toHaveBeenCalledWith('plan_upgrade_seen', { module: 'repairs' });
  });

  it('keeps portal customers anonymous', async () => {
    const analytics = await loadAnalytics('phc_test');

    analytics.startPortal();

    expect(posthog.identify).not.toHaveBeenCalled();
    expect(posthog.register).toHaveBeenCalledWith({ app: 'portal' });
  });
});
