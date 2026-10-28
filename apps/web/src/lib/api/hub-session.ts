/**
 * The postMessage handshake with the core-platform hub, which shows CarStatus in a
 * cross-origin iframe. The hub owns the session: it pushes the IAM token
 * (`corehub.hub.v1.token`), clears it (`corehub.hub.v1.signOut`) and sends the tenant's
 * visual style (`corehub.hub.v1.theme`). CarStatus keeps its own design and only takes the
 * colors and the light/dark mode from there.
 *
 * Message names mirror the hub's post-message-protocol.ts; they are re-declared here
 * because the two apps live in different repositories.
 */
const HUB_TO_MODULE = {
  token: 'corehub.hub.v1.token',
  signOut: 'corehub.hub.v1.signOut',
  theme: 'corehub.hub.v1.theme',
} as const;

const MODULE_TO_HUB = {
  ready: 'corehub.module.v1.ready',
  requestToken: 'corehub.module.v1.requestToken',
} as const;

/** Where the hub runs: the only origin whose messages are trusted and that we post to. */
export const HUB_ORIGIN = process.env['NEXT_PUBLIC_HUB_ORIGIN'] ?? 'http://localhost:3001';

export interface HubTheme {
  colorTheme: string;
  mode: 'light' | 'dark';
}

/** The parts of `window` the handshake uses, so tests can drive it without a browser. */
export interface HubHost {
  addEventListener: (type: 'message', listener: (event: MessageEvent) => void) => void;
  removeEventListener: (type: 'message', listener: (event: MessageEvent) => void) => void;
  /** The hub's window when framed; the page's own window otherwise. */
  parent: { postMessage: (message: unknown, targetOrigin: string) => void };
  isFramed: boolean;
}

export interface HubSession {
  /** Starts listening and asks the hub for the token. Returns the cleanup. */
  start: () => () => void;
  /** The current token, or the first one the hub sends; null if none comes in time or there is no hub. */
  waitForToken: (options?: { differentFrom?: string | undefined }) => Promise<string | null>;
  /** Asks the hub to send its current token again, after the API rejected ours. */
  requestToken: () => void;
  /** Calls back with the latest theme now (if one arrived) and on every change. */
  subscribeToTheme: (callback: (theme: HubTheme) => void) => () => void;
  /** Calls back when the hub ends the session, so the app can stop showing stale screens. */
  subscribeToSignOut: (callback: () => void) => () => void;
}

const isHubTheme = (value: unknown): value is HubTheme => {
  const candidate = value as Partial<HubTheme> | null;
  return (
    typeof candidate?.colorTheme === 'string' &&
    (candidate.mode === 'light' || candidate.mode === 'dark')
  );
};

export function createHubSession({
  hubOrigin,
  host,
  timeoutMs = 5000,
}: {
  hubOrigin: string;
  host: HubHost | undefined;
  timeoutMs?: number | undefined;
}): HubSession {
  let token: string | null = null;
  let theme: HubTheme | null = null;
  const tokenListeners = new Set<(token: string | null) => void>();
  const themeListeners = new Set<(theme: HubTheme) => void>();

  const handleMessage = (event: MessageEvent) => {
    if (event.origin !== hubOrigin) {
      return;
    }
    const data = event.data as { type?: unknown; token?: unknown } | null;
    if (data?.type === HUB_TO_MODULE.token && typeof data.token === 'string') {
      token = data.token;
    } else if (data?.type === HUB_TO_MODULE.signOut) {
      token = null;
    } else if (data?.type === HUB_TO_MODULE.theme && isHubTheme(data)) {
      const received = { colorTheme: data.colorTheme, mode: data.mode };
      theme = received;
      themeListeners.forEach((listener) => {
        listener(received);
      });
      return;
    } else {
      return;
    }
    tokenListeners.forEach((listener) => {
      listener(token);
    });
  };

  const requestToken = () => {
    if (host?.isFramed) {
      host.parent.postMessage({ type: MODULE_TO_HUB.requestToken }, hubOrigin);
    }
  };

  return {
    start: () => {
      if (!host) {
        return () => undefined;
      }
      host.addEventListener('message', handleMessage);
      if (host.isFramed) {
        host.parent.postMessage({ type: MODULE_TO_HUB.ready }, hubOrigin);
      }
      requestToken();
      return () => {
        host.removeEventListener('message', handleMessage);
      };
    },

    waitForToken: ({ differentFrom } = {}) => {
      if (token !== null && token !== differentFrom) {
        return Promise.resolve(token);
      }
      // Outside the hub, such as the customer portal, nobody will send one: waiting would
      // hold every request for the whole timeout.
      if (!host?.isFramed) {
        return Promise.resolve(null);
      }
      return new Promise((resolve) => {
        const listener = (next: string | null) => {
          if (next !== null && next !== differentFrom) {
            finish(next);
          }
        };
        const timer = setTimeout(() => {
          finish(null);
        }, timeoutMs);
        const finish = (value: string | null) => {
          clearTimeout(timer);
          tokenListeners.delete(listener);
          resolve(value);
        };
        tokenListeners.add(listener);
      });
    },

    requestToken,

    subscribeToTheme: (callback) => {
      themeListeners.add(callback);
      if (theme) {
        callback(theme);
      }
      return () => {
        themeListeners.delete(callback);
      };
    },

    subscribeToSignOut: (callback) => {
      const listener = (next: string | null) => {
        if (next === null) {
          callback();
        }
      };
      tokenListeners.add(listener);
      return () => {
        tokenListeners.delete(listener);
      };
    },
  };
}

/** The app's one session with the hub. Inert on the server, where there is no window. */
export const hubSession = createHubSession({
  hubOrigin: HUB_ORIGIN,
  host:
    typeof window === 'undefined'
      ? undefined
      : {
          addEventListener: (type, listener) => {
            window.addEventListener(type, listener);
          },
          removeEventListener: (type, listener) => {
            window.removeEventListener(type, listener);
          },
          parent: window.parent,
          isFramed: window.parent !== window,
        },
});
