import { ServiceError } from '@core/core/errors';

/**
 * User-facing copy per stable API error code. UI copy is Spanish: see the project CLAUDE.md.
 * Keys are the codes in apps/api/src/errors.ts.
 */
const messagesByCode: Record<string, string> = {
  INVALID_CREDENTIALS: 'El email o la contraseña no son correctos.',
  NO_SHOP_ACCESS: 'Tu usuario no tiene un taller asignado. Pedile acceso al dueño.',
  INVALID_REFRESH_TOKEN: 'Tu sesión terminó. Iniciá sesión de nuevo.',
  SESSION_REQUIRED: 'Iniciá sesión para continuar.',
  UNAUTHORIZED: 'Tu sesión terminó. Iniciá sesión de nuevo.',
  FORBIDDEN: 'Tu rol no permite hacer esto. Pedíselo al dueño del taller.',
  NOT_FOUND: 'No encontramos lo que buscabas. Puede que alguien lo haya borrado.',
  VALIDATION_ERROR: 'Revisá los datos ingresados.',
  CUSTOMER_HAS_VEHICLES:
    'El cliente todavía tiene vehículos. Borralos o pasáselos a otro cliente primero.',
  PLATE_TAKEN: 'Ya hay otro vehículo con esa patente.',
  VIN_TAKEN: 'Ya hay otro vehículo con ese VIN.',
  SERVICE_TYPE_NAME_TAKEN: 'Ya hay un servicio con ese nombre.',
  PART_SKU_TAKEN: 'Ya hay otro repuesto con ese código.',
  INVALID_STATUS_CHANGE: 'La orden no puede pasar a ese estado desde el actual.',
  ORDER_LOCKED: 'La orden ya está terminada. Reabrila para cambiar ítems o precios.',
  ORDER_NOT_DELETABLE: 'Solo se pueden borrar órdenes recién abiertas o canceladas.',
  VEHICLE_HAS_ORDERS: 'El vehículo tiene órdenes de servicio y su historial no se puede borrar.',
  CUSTOMER_HAS_ORDERS: 'El cliente tiene órdenes de servicio y su historial no se puede borrar.',
};

const fallbackMessage = 'Algo salió mal. Probá de nuevo en un momento.';
const networkMessage = 'No pudimos conectar con el servidor. Revisá tu conexión.';

/** The one place an error becomes text a person reads. */
export function getErrorMessage(error: unknown): string {
  if (!(error instanceof ServiceError)) {
    return fallbackMessage;
  }

  const code = getApiErrorCode(error) ?? error.code;
  if (code !== null && code in messagesByCode) {
    return messagesByCode[code] ?? fallbackMessage;
  }

  if (error.isUnauthorized) {
    return messagesByCode['UNAUTHORIZED'] ?? fallbackMessage;
  }

  if (error.isNetworkError) {
    return networkMessage;
  }

  return fallbackMessage;
}

/**
 * The API's own code from the `{ success: false, error: { code } }` envelope. Errors that come
 * through the shared Axios client keep it on the response; `ServiceError.code` holds Axios's.
 */
function getApiErrorCode(error: ServiceError): string | null {
  const { originalError } = error;
  if (
    typeof originalError !== 'object' ||
    originalError === null ||
    !('response' in originalError)
  ) {
    return null;
  }
  const { response } = originalError as { response?: { data?: unknown } };
  const data = response?.data;
  if (typeof data !== 'object' || data === null || !('error' in data)) {
    return null;
  }
  const { error: apiError } = data as { error?: { code?: unknown } };
  return typeof apiError?.code === 'string' ? apiError.code : null;
}
