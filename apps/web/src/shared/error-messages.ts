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
  PHOTO_TYPE_NOT_ALLOWED: 'Ese archivo no es una foto que podamos guardar. Usá JPG, PNG o WebP.',
  PHOTO_TOO_LARGE: 'La foto es demasiado pesada. Probá con una de menos de 10 MB.',
  PHOTO_LIMIT_REACHED:
    'Ya llegaste al máximo de fotos (30 por orden, 12 por vehículo). Borrá alguna para sumar otra.',
  VEHICLE_PHOTO_REQUIRED: 'Agregá al menos una foto del vehículo para registrarlo.',
  LAST_VEHICLE_PHOTO:
    'Es la única foto del vehículo y tiene que quedar al menos una. Agregá otra antes de borrarla.',
  PHOTO_STORAGE_UNAVAILABLE:
    'Las fotos no están configuradas en el servidor. Pedile al dueño que lo revise.',
  MAINTENANCE_RULE_SCOPE_TAKEN:
    'Ya hay un plan para ese servicio y ese tipo de vehículo. Editá el que existe.',
  MAINTENANCE_RULE_NO_INTERVAL: 'Indicá cada cuántos kilómetros, cada cuántos meses, o ambos.',
  PORTAL_LINK_INVALID:
    'El link venció o ya no sirve. Pedí uno nuevo desde el QR de tu vehículo o al taller.',
  PORTAL_SESSION_REQUIRED: 'Abrí el link que te mandó el taller para ver tus vehículos.',
  APPOINTMENT_DATE_OUT_OF_RANGE: 'Elegí un día entre mañana y los próximos dos meses.',
  APPOINTMENT_LIMIT_REACHED:
    'Ya tenés 3 turnos pedidos o confirmados. Esperá la respuesta del taller o cancelá alguno.',
  APPOINTMENT_CLOSED: 'Ese turno ya fue rechazado, cancelado o ya pasó.',
  APPOINTMENT_TIME_PASSED: 'Ese horario ya pasó. Elegí uno más adelante.',
  STAFF_MEMBER_EXISTS: 'Esa persona ya está en el equipo.',
  CANNOT_MANAGE_SELF:
    'No podés cambiar tu propio rol ni quitarte del equipo. Tu contraseña se cambia desde Mi cuenta.',
  LAST_OWNER: 'El taller tiene que tener al menos un dueño.',
  SHARED_ACCOUNT:
    'Esa cuenta también se usa en otro taller: solo la persona puede cambiar su contraseña.',
  EMAIL_TAKEN: 'Ya hay otra cuenta con ese email.',
  CURRENT_PASSWORD_INCORRECT: 'La contraseña actual no es correcta.',
  REPAIR_JOB_CLOSED: 'La reparación está cancelada. Reabrila para cambiarla.',
  REPAIR_JOB_HAS_ORDERS:
    'Hay etapas con órdenes. Cancelá la reparación o desvinculá las órdenes antes de borrarla.',
  REPAIR_STAGE_HAS_ORDER:
    'La etapa ya tiene una orden. Para saltearla, cancelá la orden; para borrarla, desvinculala.',
  REPAIR_ORDER_ALREADY_LINKED: 'Esa orden ya está en una etapa de otra reparación.',
  REPAIR_ORDER_OTHER_VEHICLE: 'Esa orden es de otro vehículo.',
  LAST_REPAIR_STAGE: 'La reparación tiene que tener al menos una etapa.',
  REPAIR_STAGE_LIMIT_REACHED: 'Una reparación puede tener hasta 30 etapas.',
  REPAIR_TEMPLATE_NAME_TAKEN: 'Ya hay una plantilla con ese nombre.',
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
