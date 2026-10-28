import { describe, expect, it } from 'vitest';

import { withCurrent } from './shop-settings.constants';
import {
  isAssistantFormDirty,
  isValidEmail,
  parseLocation,
  toAssistantFormData,
  toAssistantUpdate,
  toShopFormData,
  toShopSettings,
} from './shop-settings.types';

const formData = {
  name: 'CBEN Service',
  slogan: 'Todo en un solo lugar',
  address: 'Félix Bogado 545 casi Haití',
  phone: '0974 110-217',
  email: 'hola@cben.com.py',
  website: 'cben.com.py',
  location: '-25.30401914925887, -57.631874731940364',
  currency: 'PYG',
  timezone: 'America/Asuncion',
};

describe('shop settings form', () => {
  it('reads a point as Google Maps copies it', () => {
    expect(parseLocation('-25.30401914925887, -57.631874731940364')).toEqual({
      latitude: -25.30401914925887,
      longitude: -57.631874731940364,
    });
    expect(parseLocation('  ')).toBeNull();
  });

  it('flags anything that is not a point on Earth', () => {
    expect(parseLocation('-25.3')).toBeUndefined();
    expect(parseLocation('-25.3, ')).toBeUndefined();
    expect(parseLocation('abc, -57.6')).toBeUndefined();
    expect(parseLocation('-95, -57.6')).toBeUndefined();
    expect(parseLocation('-25.3, 190')).toBeUndefined();
  });

  it('accepts a blank email or a whole one', () => {
    expect(isValidEmail('')).toBe(true);
    expect(isValidEmail(' hola@cben.com.py ')).toBe(true);
    expect(isValidEmail('hola@')).toBe(false);
    expect(isValidEmail('hola@cben')).toBe(false);
  });

  it('builds the payload without the name, and none while the email or the point is wrong', () => {
    const { name: _name, ...editable } = formData;
    expect(toShopSettings(formData)).toEqual({
      ...editable,
      location: { latitude: -25.30401914925887, longitude: -57.631874731940364 },
    });
    expect(toShopSettings({ ...formData, location: '' })).toMatchObject({ location: null });
    expect(toShopSettings({ ...formData, name: ' ' })).not.toBeNull();
    expect(toShopSettings({ ...formData, email: 'hola@' })).toBeNull();
    expect(toShopSettings({ ...formData, location: '-25.3' })).toBeNull();
  });

  it('round-trips a saved shop into the form', () => {
    const shop = {
      ...formData,
      location: { latitude: -25.30401914925887, longitude: -57.631874731940364 },
      logoUrl: null,
    };

    expect(toShopFormData(shop)).toEqual(formData);
    expect(
      toShopFormData({ ...shop, slogan: null, email: null, website: null, location: null })
    ).toMatchObject({ slogan: '', email: '', website: '', location: '' });
  });

  it('keeps a saved value the list does not have', () => {
    const options = [{ value: 'ARS', label: 'Peso argentino (ARS)' }];

    expect(withCurrent(options, 'ARS')).toEqual(options);
    expect(withCurrent(options, 'GBP')).toEqual([...options, { value: 'GBP', label: 'GBP' }]);
  });
});

describe('assistant form', () => {
  const language = {
    provider: 'claude' as const,
    model: 'claude-opus-5-5',
    isConfigured: true,
    readsImages: true,
  };
  const saved = {
    instructions: 'Revisar frenos en cada service.',
    vocabulary: null,
    reception: language,
    summary: language,
    transcription: { provider: 'browser' as const, isConfigured: false },
    speech: { provider: 'browser' as const, isConfigured: false },
    updatedAt: '2026-10-22T12:00:00.000Z',
  };

  it('starts clean, and sends blanks as nothing', () => {
    const form = toAssistantFormData(saved);

    expect(form).toEqual({ instructions: 'Revisar frenos en cada service.', vocabulary: '' });
    expect(isAssistantFormDirty(form, saved)).toBe(false);
    expect(toAssistantUpdate({ ...form, vocabulary: '  ' })).toEqual({
      instructions: 'Revisar frenos en cada service.',
      vocabulary: null,
    });
  });

  it('is dirty once the words change, trimmed', () => {
    const form = { ...toAssistantFormData(saved), vocabulary: ' chapería ' };

    expect(isAssistantFormDirty(form, saved)).toBe(true);
    expect(toAssistantUpdate(form)).toEqual({
      instructions: 'Revisar frenos en cada service.',
      vocabulary: 'chapería',
    });
  });
});
