import { ServiceError } from '@core/core/errors';
import { createServicesStore } from '@core/core/react';
import { createCoreServices } from '@core/core/services';

import { createHubAuthStrategy, createPortalTokenStorage, hubSession } from './api';
import { resolveApiUrl } from './api-url';

// ─── Auth strategy ─────────────────────────────────────

/**
 * The generator writes NEXT_PUBLIC_API_URL into .env; the fallback matches the port
 * apps/api listens on by default. A {host} in it becomes the address the page was opened with.
 */
const baseUrl = resolveApiUrl(
  process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3011/api',
  typeof window === 'undefined' ? undefined : window.location.hostname
);

/** Staff sign in through the core-platform hub, which hands the IAM token over. See ./api/hub-session.ts. */
const hubAuthStrategy = createHubAuthStrategy({ session: hubSession });

// ─── Core services ─────────────────────────────────────

// No storage: the token lives in memory, because the hub is its owner and re-sends it on
// every load. Keeping a copy in localStorage would outlive a sign-out made in the hub.
const coreServices = createCoreServices({
  auth: { type: 'custom', strategy: hubAuthStrategy },
  baseUrl,
  storagePrefix: 'carstatus',
});

const unauthorizedListeners = new Set<() => void>();

// Runs after the core error interceptor, so a 401 here is one the hub could not fix with a
// new token: the session is over, and the screen that made the call cannot recover it.
coreServices.httpClient.interceptors.response.use(undefined, (error: unknown) => {
  if (error instanceof ServiceError && error.isUnauthorized) {
    unauthorizedListeners.forEach((listener) => {
      listener();
    });
  }
  return Promise.reject(error instanceof Error ? error : new Error(String(error)));
});

/** Calls back on every request the API rejected for lack of a valid session. */
export function subscribeToUnauthorized(callback: () => void): () => void {
  unauthorizedListeners.add(callback);
  return () => {
    unauthorizedListeners.delete(callback);
  };
}

/**
 * Multipart uploads through the authenticated client. The explicit header stops axios from
 * turning the FormData into JSON; the browser then fills in the boundary.
 */
export async function postForm<R>(path: string, form: FormData): Promise<R> {
  const response = await coreServices.httpClient.post<R>(path, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

/** Files the API sends back (PDFs), through the authenticated client. */
export async function getFile(path: string): Promise<Blob> {
  const response = await coreServices.httpClient.get<Blob>(path, { responseType: 'blob' });
  return response.data;
}

// ─── Customer portal ───────────────────────────────────

/** The customer's portal session on this device. */
const portalTokenStorage = createPortalTokenStorage();

/**
 * The API reads the portal session from its own header: the shared client sets Authorization
 * to the staff token whenever one is stored, and staff may open a customer's link themselves.
 */
const PORTAL_TOKEN_HEADER = 'X-Portal-Token';

function withPortalToken() {
  const token = portalTokenStorage.get();
  return { headers: token ? { [PORTAL_TOKEN_HEADER]: token } : {} };
}

/** Calls to `/portal`, through the shared client, as the customer signed in on this device. */
const portalClient = {
  get: async <R>(path: string): Promise<R> =>
    (await coreServices.httpClient.get<R>(path, withPortalToken())).data,
  post: async <R>(path: string, body?: unknown): Promise<R> =>
    (await coreServices.httpClient.post<R>(path, body, withPortalToken())).data,
  delete: async <R>(path: string): Promise<R> =>
    (await coreServices.httpClient.delete<R>(path, withPortalToken())).data,
  // Same header trick as postForm, on top of the portal session's.
  postForm: async <R>(path: string, form: FormData): Promise<R> =>
    (
      await coreServices.httpClient.post<R>(path, form, {
        headers: { ...withPortalToken().headers, 'Content-Type': 'multipart/form-data' },
      })
    ).data,
};

// ─── Zustand store + hooks ─────────────────────────────

export const { store, useServices, useServicesStore } = createServicesStore();

export { coreServices, hubSession, portalClient, portalTokenStorage };
