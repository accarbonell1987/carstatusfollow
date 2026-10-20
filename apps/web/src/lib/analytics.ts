/**
 * Product analytics with PostHog: where people click, which screens they use, where they
 * stop. The per-shop numbers (active people, orders, portal use) come from the API's own
 * usage metrics; this adds what only the browser sees.
 *
 * Off unless NEXT_PUBLIC_POSTHOG_KEY is set at build time. Built to send ids, never people's
 * data: staff are identified by their CarStatus user id, customers stay anonymous, element
 * text and attributes are masked (screens show names, phones and plates) and there are no
 * session recordings.
 */
import posthog from 'posthog-js';

const POSTHOG_KEY = process.env['NEXT_PUBLIC_POSTHOG_KEY'] ?? '';
const POSTHOG_HOST = process.env['NEXT_PUBLIC_POSTHOG_HOST'] ?? 'https://eu.i.posthog.com';

/** What the code reports by name; clicks and page views are captured on their own. */
export type AnalyticsEvent =
  'whatsapp_opened' | 'history_pdf_downloaded' | 'sticker_downloaded' | 'plan_upgrade_seen';

let isStarted = false;

function start(): boolean {
  if (POSTHOG_KEY === '' || typeof window === 'undefined') {
    return false;
  }
  if (!isStarted) {
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      // The staff screens run in Corehub's iframe, where third-party cookies are blocked.
      persistence: 'localStorage',
      person_profiles: 'identified_only',
      capture_pageview: 'history_change',
      mask_all_text: true,
      mask_all_element_attributes: true,
      disable_session_recording: true,
      disable_surveys: true,
    });
    isStarted = true;
  }
  return true;
}

export const analytics = {
  /** A staff member, grouped by shop so PostHog can count shops and not only people. */
  identifyStaff({
    userId,
    shopId,
    role,
    modules,
  }: {
    userId: string;
    shopId: string;
    role: string;
    modules: readonly string[];
  }): void {
    if (!start()) {
      return;
    }
    posthog.identify(userId, { role });
    // shop_id on every event breaks numbers down by shop on any PostHog plan; the group
    // does the same in PostHog's group analytics, when the project has it.
    posthog.register({ app: 'staff', shop_id: shopId });
    posthog.group('shop', shopId, { modules: modules.join(',') });
  },

  /** A portal visit: anonymous, only tagged as the portal so it is told apart from staff. */
  startPortal(): void {
    if (!start()) {
      return;
    }
    posthog.register({ app: 'portal' });
  },

  track(event: AnalyticsEvent, properties?: Record<string, string>): void {
    if (isStarted) {
      posthog.capture(event, properties);
    }
  },
};
