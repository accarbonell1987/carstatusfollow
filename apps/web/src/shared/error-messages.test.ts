import { ServiceError } from '@core/core/errors';
import { describe, expect, it } from 'vitest';

import { getErrorMessage } from './error-messages';

function createAxiosLikeError(status: number, body: unknown): ServiceError {
  return new ServiceError('Conflict', status, 'ERR_BAD_REQUEST', '/vehicles', {
    response: { status, data: body },
  });
}

describe('getErrorMessage', () => {
  it('uses the API code from the envelope, not the Axios code', () => {
    const error = createAxiosLikeError(409, { success: false, error: { code: 'PLATE_TAKEN' } });

    expect(getErrorMessage(error)).toBe('Ya hay otro vehículo con esa patente.');
  });

  it('uses the code a ServiceError carries directly', () => {
    const error = new ServiceError('Forbidden', 403, 'ENTITLEMENT_REQUIRED', '/auth/me');

    expect(getErrorMessage(error)).toBe(
      'Tu organización no tiene CarStatus activo. Revisá el plan o el período de prueba en Corehub.'
    );
  });

  it('falls back by status when the code is unknown', () => {
    const error = createAxiosLikeError(401, { success: false, error: { code: 'SOMETHING_NEW' } });

    expect(getErrorMessage(error)).toBe('Tu sesión terminó. Volvé a entrar desde Corehub.');
  });

  it('explains the vehicle photo rules by code', () => {
    const required = createAxiosLikeError(400, {
      success: false,
      error: { code: 'VEHICLE_PHOTO_REQUIRED' },
    });
    const last = createAxiosLikeError(409, {
      success: false,
      error: { code: 'LAST_VEHICLE_PHOTO' },
    });

    expect(getErrorMessage(required)).toBe(
      'Agregá al menos una foto del vehículo para registrarlo.'
    );
    expect(getErrorMessage(last)).toContain('tiene que quedar al menos una');
  });

  it('tells the owner what to do about a key outside a workspace or pasted wrong', () => {
    const outside = createAxiosLikeError(422, {
      success: false,
      error: { code: 'AI_KEY_NOT_IN_WORKSPACE' },
    });
    const malformed = createAxiosLikeError(400, {
      success: false,
      error: { code: 'AI_KEY_MALFORMED' },
    });

    expect(getErrorMessage(outside)).toContain('workspace');
    expect(getErrorMessage(malformed)).toContain('Copiala de nuevo');
  });

  it('never shows raw text for unexpected errors', () => {
    expect(getErrorMessage(new Error('boom'))).toBe(
      'Algo salió mal. Probá de nuevo en un momento.'
    );
  });

  it('says the assistant could not complete a dictation, for any view', () => {
    const error = createAxiosLikeError(502, {
      success: false,
      error: { code: 'AI_DICTATION_FAILED' },
    });

    expect(getErrorMessage(error)).toBe(
      'El asistente no pudo completarlo con IA. Probá de nuevo o completalo a mano.'
    );
  });
});
