import { describe, expect, it } from 'vitest';

import { withCurrent } from './shop-settings.constants';
import {
  isAssistantFormDirty,
  isValidEmail,
  parseLocation,
  toAssistantFormData,
  toAssistantUpdate,
  toShopFormData,
  toSettingsSection,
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
  const saved = {
    isConfigured: true,
    keyHint: 'AbCd',
    instructions: 'Revisar frenos en cada service.',
    vocabulary: null,
    transcription: {
      provider: 'deepgram' as const,
      isConfigured: true,
      keyHint: '9876',
      model: null,
    },
    speech: {
      provider: 'browser' as const,
      isConfigured: false,
      keyHint: null,
      voice: null,
      usesTranscriptionKey: false,
    },
    updatedAt: '2026-10-22T12:00:00.000Z',
  };

  it('never shows the saved key and keeps it when the field stays blank', () => {
    const form = toAssistantFormData(saved);

    expect(form.apiKey).toBe('');
    expect(isAssistantFormDirty(form, saved)).toBe(false);
    expect(toAssistantUpdate({ ...form, vocabulary: '  ' })).toEqual({
      instructions: 'Revisar frenos en cada service.',
      vocabulary: null,
      transcriptionProvider: 'deepgram',
      transcriptionModel: null,
      speechProvider: 'browser',
      speechVoice: null,
    });
  });

  it('sends a new key typed in', () => {
    const form = { ...toAssistantFormData(saved), apiKey: ' sk-ant-new ' };

    expect(isAssistantFormDirty(form, saved)).toBe(true);
    expect(toAssistantUpdate(form)).toMatchObject({ apiKey: 'sk-ant-new' });
  });

  it("sends the transcription provider's new key and model", () => {
    const form = {
      ...toAssistantFormData(saved),
      transcriptionKey: ' dg-new ',
      transcriptionModel: 'nova-2',
    };

    expect(isAssistantFormDirty(form, saved)).toBe(true);
    expect(toAssistantUpdate(form)).toMatchObject({
      transcriptionProvider: 'deepgram',
      transcriptionKey: 'dg-new',
      transcriptionModel: 'nova-2',
    });
  });

  it('sends no key or model for the phone dictation', () => {
    const form = {
      ...toAssistantFormData(saved),
      transcriptionProvider: 'browser' as const,
      transcriptionKey: 'left over',
      transcriptionModel: 'nova-2',
    };

    expect(isAssistantFormDirty(form, saved)).toBe(true);
    expect(toAssistantUpdate(form)).toEqual({
      instructions: 'Revisar frenos en cada service.',
      vocabulary: null,
      transcriptionProvider: 'browser',
      transcriptionModel: null,
      speechProvider: 'browser',
      speechVoice: null,
    });
  });

  it("sends the voice provider's key and voice, and none for the phone's voice", () => {
    const openAi = {
      ...toAssistantFormData(saved),
      speechProvider: 'openai' as const,
      speechKey: ' sk-openai ',
      speechVoice: 'sage',
    };

    expect(isAssistantFormDirty(openAi, saved)).toBe(true);
    expect(toAssistantUpdate(openAi)).toMatchObject({
      speechProvider: 'openai',
      speechKey: 'sk-openai',
      speechVoice: 'sage',
    });
    expect(toAssistantUpdate({ ...openAi, speechProvider: 'browser' })).toMatchObject({
      speechProvider: 'browser',
      speechVoice: null,
    });
    expect(toAssistantUpdate({ ...openAi, speechProvider: 'browser' })).not.toHaveProperty(
      'speechKey'
    );
  });
});

describe('toSettingsSection', () => {
  const all = ['profile', 'notices', 'assistant'] as const;

  it('opens the section the link asks for', () => {
    expect(toSettingsSection('assistant', all)).toBe('assistant');
  });

  it("falls back to the shop's data for a missing or unknown section", () => {
    expect(toSettingsSection(null, all)).toBe('profile');
    expect(toSettingsSection('billing', all)).toBe('profile');
  });

  it('does not open the notices on a plan without the portal', () => {
    expect(toSettingsSection('notices', ['profile', 'assistant'])).toBe('profile');
  });
});
