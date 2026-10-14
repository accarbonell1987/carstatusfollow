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
  VALIDATION_ERROR: 'Revisá los datos ingresados.',
};

const fallbackMessage = 'Algo salió mal. Probá de nuevo en un momento.';
const networkMessage = 'No pudimos conectar con el servidor. Revisá tu conexión.';

/** The one place an error becomes text a person reads. */
export function getErrorMessage(error: unknown): string {
  if (!(error instanceof ServiceError)) {
    return fallbackMessage;
  }

  if (error.code !== null && error.code in messagesByCode) {
    return messagesByCode[error.code] ?? fallbackMessage;
  }

  if (error.isUnauthorized) {
    return messagesByCode['UNAUTHORIZED'] ?? fallbackMessage;
  }

  if (error.isNetworkError) {
    return networkMessage;
  }

  return fallbackMessage;
}
