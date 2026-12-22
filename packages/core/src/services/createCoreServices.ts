import type { AxiosInstance } from 'axios';

import { ApiAuthStrategy } from '../auth/ApiAuthStrategy';
import { OAuthStrategy } from '../auth/OAuthStrategy';
import { Token } from '../auth/Token';
import type {
  AuthStrategy,
  ITokenProvider,
  TokenStorage,
  OAuthConfig,
  ApiAuthConfig,
} from '../auth/types';
import { ServiceError } from '../errors/ServiceError';
import { createHttpClient } from '../http/createHttpClient';

import { CrudService } from './CrudService';
import type { HttpHelpers, ServiceExtender } from './types';

// ─── Reachable base URL ─────────────────────────────────

const LOOPBACK_URL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i;
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Refuses a loopback API URL in a page that is not itself served from loopback.
 *
 * A development fallback such as `http://localhost:3005/api` that survives into a
 * deployed build does not break the build or the first render: it breaks the first
 * request, in the user's browser, which points at the user's own machine. Failing at
 * startup puts the cause in front of whoever deploys instead. Relative URLs, the server
 * side and a page opened on localhost are left alone.
 */
function assertReachableBaseUrl(baseUrl: string): void {
  if (typeof window === 'undefined' || !LOOPBACK_URL.test(baseUrl)) return;
  if (LOOPBACK_HOSTS.has(globalThis.location.hostname)) return;

  throw new ServiceError(
    `The API base URL ${baseUrl} points at localhost, but this page is served from ${globalThis.location.hostname}: the browser cannot reach it. Set NEXT_PUBLIC_API_URL at build time.`,
    null,
    'API_URL_UNREACHABLE',
    baseUrl
  );
}

// ─── Configuración de auth por tipo ─────────────────────

interface OAuthAuthConfig {
  type: 'oauth';
  config: OAuthConfig;
}

interface ApiAuthAuthConfig {
  type: 'api';
  config: ApiAuthConfig;
}

interface CustomAuthConfig {
  type: 'custom';
  strategy: AuthStrategy;
}

type AuthConfig = OAuthAuthConfig | ApiAuthAuthConfig | CustomAuthConfig;

// ─── Configuración principal ────────────────────────────

export interface CoreServicesConfig {
  /** Configuración de autenticación */
  auth: AuthConfig;
  /** URL base para el HTTP client (ej: 'https://api.example.com/v1') */
  baseUrl: string;
  /** Timeout en milisegundos (default: 30000) */
  timeout?: number;
  /** Headers adicionales para todas las peticiones */
  headers?: Record<string, string>;
  /** Storage para tokens (default: memoria) */
  storage?: TokenStorage;
  /** Prefijo para las keys en storage (default: 'auth') */
  storagePrefix?: string;
}

// ─── Resultado ──────────────────────────────────────────

export interface CoreServices {
  /** Proveedor de tokens (para uso directo o en componentes) */
  tokenProvider: ITokenProvider;
  /** Instancia Axios pre-configurada con auth + error interceptors */
  httpClient: AxiosInstance;
  /**
   * Crea un CrudService tipado, conectado al httpClient ya configurado.
   * Opcionalmente acepta un callback de extensión para agregar métodos custom.
   *
   * @example
   * ```ts
   * // Uso básico (sin extensiones)
   * interface User { id: number; name: string; email: string }
   * const usersService = core.createService<User>('/users');
   * const users = await usersService.getAll();
   *
   * // Con extensiones
   * interface UserExtensions {
   *   batchCreate: (users: UserCreate[]) => Promise<BatchResult>;
   *   assignRole: (id: string, roleId: string) => Promise<User>;
   * }
   * const usersService = core.createService<User, UserCreate, UserUpdate, UserExtensions>(
   *   '/users',
   *   (http, basePath) => ({
   *     batchCreate: (users) => http.post<BatchResult>(`${basePath}/batch`, { users }),
   *     assignRole: (id, roleId) => http.post<User>(`${basePath}/${id}/assign-role`, { roleId }),
   *   })
   * );
   * // usersService tiene: getAll, getById, create, update, remove, filter + batchCreate, assignRole
   * ```
   */
  createService: <
    T extends { id: string | number },
    TCreate = Omit<T, 'id'>,
    TUpdate = Partial<TCreate>,
    E extends object = Record<string, never>,
  >(
    path: string,
    extend?: ServiceExtender<T, TCreate, TUpdate, E>
  ) => E extends Record<string, never>
    ? CrudService<T, TCreate, TUpdate>
    : CrudService<T, TCreate, TUpdate> & E;
}

// ─── Factory ────────────────────────────────────────────

/**
 * Composition Root: ensambla el sistema de autenticación y HTTP.
 *
 * Esta función es el único lugar donde se crean dependencias concretas.
 * Todo el resto de la aplicación depende de interfaces (ITokenProvider,
 * AxiosInstance, CrudService<T>).
 *
 * @example
 * ```ts
 * // Con OAuth2
 * const core = createCoreServices({
 *   auth: { type: 'oauth', config: { url, clientId, clientSecret } },
 *   baseUrl: 'https://api.example.com/v1',
 * });
 *
 * // Con API simple
 * const core = createCoreServices({
 *   auth: {
 *     type: 'api',
 *     config: { loginUrl: '/auth/login', refreshUrl: '/auth/refresh', credentials: { email, password } },
 *   },
 *   baseUrl: 'https://api.example.com/v1',
 * });
 *
 * // Crear servicios
 * const usersService = core.createService<User>('/users');
 * const ordersService = core.createService<Order>('/orders');
 * ```
 */
export function createCoreServices(config: CoreServicesConfig): CoreServices {
  assertReachableBaseUrl(config.baseUrl);

  const strategy = buildAuthStrategy(config.auth);

  const tokenProvider = new Token(strategy, config.storage, config.storagePrefix);

  const httpClientConfig: Parameters<typeof createHttpClient>[0] = {
    baseUrl: config.baseUrl,
    tokenProvider,
  };
  if (config.timeout !== undefined) httpClientConfig.timeout = config.timeout;
  if (config.headers !== undefined) httpClientConfig.headers = config.headers;

  const httpClient = createHttpClient(httpClientConfig);

  const createService = <
    T extends { id: string | number },
    TCreate = Omit<T, 'id'>,
    TUpdate = Partial<TCreate>,
    E extends object = Record<string, never>,
  >(
    path: string,
    extend?: ServiceExtender<T, TCreate, TUpdate, E>
  ): E extends Record<string, never>
    ? CrudService<T, TCreate, TUpdate>
    : CrudService<T, TCreate, TUpdate> & E => {
    const base = new CrudService<T, TCreate, TUpdate>(httpClient, path);

    if (!extend) {
      return base as E extends Record<string, never>
        ? CrudService<T, TCreate, TUpdate>
        : CrudService<T, TCreate, TUpdate> & E;
    }

    return Object.assign(
      base,
      (extend as unknown as (http: HttpHelpers, basePath: string) => E)(
        createHttpHelpers(httpClient),
        path
      )
    ) as E extends Record<string, never>
      ? CrudService<T, TCreate, TUpdate>
      : CrudService<T, TCreate, TUpdate> & E;
  };

  return { tokenProvider, httpClient, createService };
}

function buildAuthStrategy(authConfig: AuthConfig): AuthStrategy {
  switch (authConfig.type) {
    case 'oauth':
      return new OAuthStrategy(authConfig.config);
    case 'api':
      return new ApiAuthStrategy(authConfig.config);
    case 'custom':
      return authConfig.strategy;
  }
}

/**
 * Creates an HttpHelpers instance from an Axios client.
 * Used internally to provide typed HTTP methods for service extensions.
 *
 * Note: The extension callback receives both httpHelpers and basePath separately.
 * The httpHelpers methods expect the FULL path (including basePath) since the
 * callback is responsible for path construction, allowing flexible URL patterns.
 */
function createHttpHelpers(httpClient: AxiosInstance): HttpHelpers {
  return {
    get: async <R>(path: string, params?: Record<string, unknown>): Promise<R> => {
      const response = await httpClient.get<R>(path, { params });
      return response.data;
    },
    post: async <R>(path: string, data?: unknown): Promise<R> => {
      const response = await httpClient.post<R>(path, data);
      return response.data;
    },
    put: async <R>(path: string, data?: unknown): Promise<R> => {
      const response = await httpClient.put<R>(path, data);
      return response.data;
    },
    patch: async <R>(path: string, data?: unknown): Promise<R> => {
      const response = await httpClient.patch<R>(path, data);
      return response.data;
    },
    delete: async <R>(path: string): Promise<R> => {
      const response = await httpClient.delete<R>(path);
      return response.data;
    },
  };
}
