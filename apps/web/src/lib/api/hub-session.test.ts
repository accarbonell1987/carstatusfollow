import { describe, expect, it, vi } from 'vitest';

import { createHubSession } from './hub-session';
import type { HubHost } from './hub-session';

const HUB = 'https://hub.test';

function createHost(isFramed = true) {
  let listener: ((event: MessageEvent) => void) | undefined;
  const postMessage = vi.fn();
  const host: HubHost = {
    addEventListener: (_type, handler) => {
      listener = handler;
    },
    removeEventListener: () => {
      listener = undefined;
    },
    parent: { postMessage },
    isFramed,
  };
  const receive = (data: unknown, origin = HUB) => {
    listener?.({ data, origin } as MessageEvent);
  };
  return { host, postMessage, receive, isListening: () => listener !== undefined };
}

describe('createHubSession', () => {
  it('announces itself to the hub and asks for the token when framed', () => {
    const { host, postMessage } = createHost();

    createHubSession({ hubOrigin: HUB, host }).start();

    expect(postMessage).toHaveBeenCalledWith({ type: 'corehub.module.v1.ready' }, HUB);
    expect(postMessage).toHaveBeenCalledWith({ type: 'corehub.module.v1.requestToken' }, HUB);
  });

  it('resolves the token the hub sends', async () => {
    const { host, receive } = createHost();
    const session = createHubSession({ hubOrigin: HUB, host });
    session.start();

    const waiting = session.waitForToken();
    receive({ type: 'corehub.hub.v1.token', token: 'jwt-1' });

    await expect(waiting).resolves.toBe('jwt-1');
  });

  it('ignores messages from any other origin', async () => {
    const { host, receive } = createHost();
    const session = createHubSession({ hubOrigin: HUB, host, timeoutMs: 20 });
    session.start();

    const waiting = session.waitForToken();
    receive({ type: 'corehub.hub.v1.token', token: 'forged' }, 'https://evil.test');

    await expect(waiting).resolves.toBeNull();
  });

  it('waits for a new token after the API rejected the current one', async () => {
    const { host, receive } = createHost();
    const session = createHubSession({ hubOrigin: HUB, host });
    session.start();
    receive({ type: 'corehub.hub.v1.token', token: 'jwt-1' });

    const waiting = session.waitForToken({ differentFrom: 'jwt-1' });
    receive({ type: 'corehub.hub.v1.token', token: 'jwt-1' });
    receive({ type: 'corehub.hub.v1.token', token: 'jwt-2' });

    await expect(waiting).resolves.toBe('jwt-2');
  });

  it('forgets the token when the hub signs out', async () => {
    const { host, receive } = createHost();
    const session = createHubSession({ hubOrigin: HUB, host, timeoutMs: 20 });
    session.start();
    receive({ type: 'corehub.hub.v1.token', token: 'jwt-1' });
    receive({ type: 'corehub.hub.v1.signOut' });

    await expect(session.waitForToken()).resolves.toBeNull();
  });

  it('passes on the tenant theme, including one that arrived before subscribing', () => {
    const { host, receive } = createHost();
    const session = createHubSession({ hubOrigin: HUB, host });
    session.start();
    receive({ type: 'corehub.hub.v1.theme', colorTheme: 'orange', mode: 'dark' });

    const callback = vi.fn();
    session.subscribeToTheme(callback);
    receive({ type: 'corehub.hub.v1.theme', colorTheme: 'blue', mode: 'light' });
    receive({ type: 'corehub.hub.v1.theme', colorTheme: 'blue', mode: 'sepia' });

    expect(callback.mock.calls).toEqual([
      [{ colorTheme: 'orange', mode: 'dark' }],
      [{ colorTheme: 'blue', mode: 'light' }],
    ]);
  });

  it('posts nothing when it is not inside the hub', () => {
    const { host, postMessage } = createHost(false);

    createHubSession({ hubOrigin: HUB, host }).start();

    expect(postMessage).not.toHaveBeenCalled();
  });

  it('answers at once without a token when it is not inside the hub', async () => {
    const { host } = createHost(false);
    const session = createHubSession({ hubOrigin: HUB, host, timeoutMs: 60_000 });
    session.start();

    await expect(session.waitForToken()).resolves.toBeNull();
  });

  it('tells subscribers when the hub signs out, and only then', () => {
    const { host, receive } = createHost();
    const session = createHubSession({ hubOrigin: HUB, host });
    session.start();
    const onSignOut = vi.fn();
    const unsubscribe = session.subscribeToSignOut(onSignOut);

    receive({ type: 'corehub.hub.v1.token', token: 'jwt-1' });
    expect(onSignOut).not.toHaveBeenCalled();

    receive({ type: 'corehub.hub.v1.signOut' });
    expect(onSignOut).toHaveBeenCalledTimes(1);

    unsubscribe();
    receive({ type: 'corehub.hub.v1.signOut' });
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
