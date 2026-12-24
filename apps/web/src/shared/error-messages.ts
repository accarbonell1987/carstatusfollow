import { ServiceError } from '@core/core/errors';

/**
 * User-facing copy per stable API error code. UI copy is Spanish: see the project CLAUDE.md.
 * Keys are the codes in apps/api/src/errors.ts.
 */
const messagesByCode: Record<string, string> = {
  HUB_SESSION_REQUIRED: 'Abrí CarStatus desde Corehub para continuar.',
  UNAUTHORIZED: 'Tu sesión terminó. Volvé a entrar desde Corehub.',
  ENTITLEMENT_REQUIRED:
    'Tu organización no tiene CarStatus activo. Revisá el plan o el período de prueba en Corehub.',
  PLAN_USER_LIMIT:
    'El plan del taller ya tiene todos sus lugares ocupados. Pedile al dueño que pase a un plan más grande, o que saque a alguien de la organización en Corehub y abra Equipo en CarStatus.',
  PLAN_ORDER_LIMIT:
    'El taller ya abrió todas las órdenes de este mes que incluye su plan. Las órdenes abiertas siguen igual; para abrir más, el dueño puede pasar a un plan más grande en Corehub.',
  PLAN_AI_CREDITS_LIMIT:
    'El taller ya usó los créditos de IA de este mes. Mientras tanto, completalo a mano. Para seguir usando el asistente, el dueño puede sumar un pack de créditos o pasar a un plan más grande en Corehub.',
  FORBIDDEN: 'Tu rol no permite hacer esto. Pedíselo al dueño del taller.',
  TEAM_ADMIN_ONLY:
    'Solo el administrador de la organización en Corehub puede ver y cambiar los roles del equipo.',
  TEAM_MEMBER_NOT_FOUND: 'Esa persona ya no está en la organización. Recargá la lista.',
  TEAM_ADMIN_ROLE_FIXED: 'El administrador de la organización siempre es Dueño en CarStatus.',
  TEAM_ROLE_MISSING:
    'Corehub todavía no tiene los roles de CarStatus. Probá de nuevo en unos minutos.',
  TEAM_UNAVAILABLE: 'Corehub no respondió. Probá de nuevo en un momento.',
  MODULE_NOT_IN_PLAN:
    'Esto no está incluido en el plan actual del taller. Consultalo directamente con el taller.',
  NOT_FOUND: 'No encontramos lo que buscabas. Puede que alguien lo haya borrado.',
  VALIDATION_ERROR: 'Revisá los datos ingresados.',
  CUSTOMER_HAS_VEHICLES:
    'El cliente todavía tiene vehículos. Borralos o pasáselos a otro cliente primero.',
  PLATE_TAKEN: 'Ya hay otro vehículo con esa patente.',
  VIN_TAKEN: 'Ya hay otro vehículo con ese VIN.',
  SERVICE_TYPE_NAME_TAKEN: 'Ya hay un servicio con ese nombre.',
  PART_SKU_TAKEN: 'Ya hay otro repuesto con ese código.',
  INVALID_PRICE_PERCENT:
    'Ese porcentaje no sirve. Para subir va de 0,01 a 1000; para bajar, de 0,01 a 99,99.',
  PART_PRICE_TOO_HIGH:
    'Con ese porcentaje algún precio pasa el máximo permitido. No se cambió ninguno; probá con uno menor.',
  PRICE_PREVIEW_OUTDATED:
    'Los precios cambiaron desde que los viste. No se cambió nada: mirá la lista y volvé a tocar Ver cambios.',
  INVALID_STATUS_CHANGE: 'La orden no puede pasar a ese estado desde el actual.',
  CUSTOMER_EMAIL_MISSING: 'El cliente no tiene email. Cargáselo en su ficha para poder avisarle.',
  CUSTOMER_NOTICES_DECLINED:
    'El cliente no acepta avisos de servicio. Si te pidió que le avises, prendelo en su ficha.',
  NOTICE_NOT_AVAILABLE: 'Una orden entregada o cancelada ya no manda avisos.',
  AI_NOT_CONFIGURED:
    'El asistente no está disponible por ahora. Ya lo estamos revisando; mientras tanto completalo a mano.',
  AI_KEY_REJECTED:
    'El asistente no está disponible por ahora. Ya lo estamos revisando; mientras tanto completalo a mano.',
  AI_KEY_NO_CREDIT:
    'El asistente no está disponible por ahora. Ya lo estamos revisando; mientras tanto completalo a mano.',
  AI_KEY_NOT_IN_WORKSPACE:
    'El asistente no está disponible por ahora. Ya lo estamos revisando; mientras tanto completalo a mano.',
  AI_REQUEST_INVALID:
    'El asistente falló por un problema nuestro, no por cómo lo contaste. Avisanos por Comentarios.',
  AI_UNAVAILABLE: 'El asistente no respondió. Probá de nuevo en un momento.',
  AI_PROVIDER_KEY_REJECTED:
    'El asistente no está disponible por ahora. Ya lo estamos revisando; mientras tanto completalo a mano.',
  AI_DRAFT_FAILED: 'El asistente no pudo armar la recepción. Probá contándolo de otra forma.',
  AI_DICTATION_FAILED:
    'El asistente no pudo completarlo con IA. Probá de nuevo o completalo a mano.',
  INTAKE_DRAFT_USED: 'Esa recepción ya abrió una orden. Para otra, armá una recepción nueva.',
  TRANSCRIPTION_NOT_CONFIGURED:
    'El dictado del asistente no está disponible por ahora. Usá el dictado del teclado o escribilo.',
  TRANSCRIPTION_KEY_REJECTED:
    'El dictado del asistente no está disponible por ahora. Usá el dictado del teclado o escribilo.',
  TRANSCRIPTION_FAILED:
    'No pudimos pasar la nota de voz a texto. Probá de nuevo o escribilo y dictalo con el teclado.',
  AUDIO_TYPE_NOT_ALLOWED: 'Ese archivo no es una grabación que podamos leer.',
  SPEECH_NOT_CONFIGURED:
    'La voz del asistente no está disponible por ahora. Probá de nuevo más tarde.',
  SPEECH_KEY_REJECTED:
    'La voz del asistente no está disponible por ahora. Probá de nuevo más tarde.',
  SPEECH_FAILED: 'No pudimos leer el resumen en voz alta. Probá de nuevo en un rato.',
  AI_ANSWER_FAILED: 'El asistente no pudo responder. Probá de nuevo en un rato.',
  AI_SUMMARY_FAILED: 'El asistente no pudo resumir el historial. Probá de nuevo en un rato.',
  NOTHING_TO_SUMMARIZE: 'Este vehículo todavía no tiene visitas para resumir.',
  ORDER_LOG_CLOSED: 'La orden ya se entregó o se canceló: su bitácora quedó cerrada.',
  LOG_NOTE_NOT_YOURS: 'Solo quien escribió la nota o el dueño pueden cambiarla.',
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
  MAINTENANCE_NO_RULE:
    'Este vehículo no sigue ese service. Agregalo al plan del vehículo con su intervalo.',
  MAINTENANCE_LAST_DONE_IN_FUTURE: 'La última vez no puede ser después de hoy.',
  MAINTENANCE_ODOMETER_REQUIRED:
    'Este service vuelve solo por kilometraje: cargá el kilometraje de la última vez.',
  PORTAL_LINK_INVALID:
    'El link venció o ya no sirve. Pedí uno nuevo desde el QR de tu vehículo o al taller.',
  PORTAL_SESSION_REQUIRED: 'Abrí el link que te mandó el taller para ver tus vehículos.',
  APPOINTMENT_DATE_OUT_OF_RANGE: 'Elegí un día entre mañana y los próximos dos meses.',
  APPOINTMENT_LIMIT_REACHED:
    'Ya tenés 3 turnos pedidos o confirmados. Esperá la respuesta del taller o cancelá alguno.',
  APPOINTMENT_CLOSED: 'Ese turno ya fue rechazado, cancelado o ya pasó.',
  APPOINTMENT_NOT_UPCOMING:
    'Ese turno ya no está confirmado o ya pasó. Actualizá la página para ver cómo está.',
  APPOINTMENT_TIME_PASSED: 'Ese horario ya pasó. Elegí uno más adelante.',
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
