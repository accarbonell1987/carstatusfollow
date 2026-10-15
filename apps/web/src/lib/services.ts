import { createServicesStore } from '@core/core/react';
import { createCoreServices } from '@core/core/services';

import { createBrowserTokenStorage, createSessionAuthStrategy } from './api';

// ─── Auth strategy ─────────────────────────────────────

/**
 * The generator writes NEXT_PUBLIC_API_URL into .env; the fallback matches the port
 * apps/api listens on by default.
 */
const baseUrl = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3011/api';

/** Shop staff session issued by apps/api. See ./api/session-auth-strategy.ts. */
const sessionAuthStrategy = createSessionAuthStrategy({ baseUrl });

// ─── Core services ─────────────────────────────────────

const coreServices = createCoreServices({
  auth: { type: 'custom', strategy: sessionAuthStrategy },
  baseUrl,
  storage: createBrowserTokenStorage(),
  storagePrefix: 'carstatus',
});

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

// ─── Zustand store + hooks ─────────────────────────────

export const { store, useServices, useServicesStore } = createServicesStore();

export { coreServices, sessionAuthStrategy };
