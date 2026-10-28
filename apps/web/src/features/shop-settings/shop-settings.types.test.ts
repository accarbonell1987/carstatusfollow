import { describe, expect, it } from 'vitest';

import { withCurrent } from './shop-settings.constants';
import {
  isClaudeFormDirty,
  isLanguageKeyMissing,
  isModelsFormDirty,
  isValidEmail,
  isVoiceFormDirty,
  missingVoiceKey,
  parseLocation,
  savedOpenAiKeyHint,
  toAssistantFormData,
  toClaudeUpdate,
  toModelsUpdate,
  toVoiceUpdate,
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
      provider: 'browser' as const,
      isConfigured: false,
      keyHint: null,
      model: null,
    },
    speech: {
      provider: 'browser' as const,
      isConfigured: false,
      keyHint: null,
      voice: null,
      usesTranscriptionKey: false,
    },
    reception: { provider: 'claude' as const, model: null, isConfigured: true },
    summary: { provider: 'claude' as const, model: null, isConfigured: true },
    deepseek: { isConfigured: false, keyHint: null },
    updatedAt: '2026-10-22T12:00:00.000Z',
  };
  const withOpenAi = {
    ...saved,
    transcription: {
      provider: 'openai' as const,
      isConfigured: true,
      keyHint: '1234',
      model: null,
    },
    speech: {
      provider: 'openai' as const,
      isConfigured: true,
      keyHint: '1234',
      voice: 'sage',
      usesTranscriptionKey: true,
    },
  };

  it('starts clean, never shows the saved keys and keeps the Claude key when blank', () => {
    const form = toAssistantFormData(saved);

    expect(form).toMatchObject({ apiKey: '', openAiKey: '', deepgramKey: '' });
    expect(isClaudeFormDirty(form, saved)).toBe(false);
    expect(isVoiceFormDirty(form, saved)).toBe(false);
    expect(toClaudeUpdate({ ...form, vocabulary: '  ' })).toEqual({
      instructions: 'Revisar frenos en cada service.',
      vocabulary: null,
    });
  });

  it('sends only the Claude fields from the Claude section', () => {
    const form = { ...toAssistantFormData(saved), apiKey: ' sk-ant-new ', openAiKey: 'sk-x' };

    expect(isClaudeFormDirty(form, saved)).toBe(true);
    expect(toClaudeUpdate(form)).toEqual({
      apiKey: 'sk-ant-new',
      instructions: 'Revisar frenos en cada service.',
      vocabulary: null,
    });
  });

  it('sends one OpenAI key to dictation and to the voice, with the default model', () => {
    const form = {
      ...toAssistantFormData(saved),
      transcriptionProvider: 'openai' as const,
      speechProvider: 'openai' as const,
      openAiKey: ' sk-openai ',
      speechVoice: 'sage',
    };

    expect(isVoiceFormDirty(form, saved)).toBe(true);
    expect(missingVoiceKey(form, saved)).toBeNull();
    expect(toVoiceUpdate(form)).toEqual({
      transcriptionProvider: 'openai',
      transcriptionKey: 'sk-openai',
      transcriptionModel: null,
      speechProvider: 'openai',
      speechKey: 'sk-openai',
      speechVoice: 'sage',
    });
  });

  it('needs an OpenAI key before choosing OpenAI for the first time', () => {
    const dictation = { ...toAssistantFormData(saved), transcriptionProvider: 'openai' as const };
    const voice = { ...toAssistantFormData(saved), speechProvider: 'openai' as const };

    expect(missingVoiceKey(dictation, saved)).toBe('openai');
    expect(missingVoiceKey(voice, saved)).toBe('openai');
    expect(missingVoiceKey({ ...voice, openAiKey: 'sk-x' }, saved)).toBeNull();
  });

  it('keeps the saved OpenAI key when the field stays blank', () => {
    const form = toAssistantFormData(withOpenAi);

    expect(isVoiceFormDirty(form, withOpenAi)).toBe(false);
    expect(missingVoiceKey(form, withOpenAi)).toBeNull();
    expect(savedOpenAiKeyHint(withOpenAi)).toBe('1234');
    expect(savedOpenAiKeyHint(saved)).toBeNull();
    expect(toVoiceUpdate(form)).not.toHaveProperty('transcriptionKey');
    expect(toVoiceUpdate(form)).not.toHaveProperty('speechKey');
  });

  it("sends no key or voice for the browser's dictation and the phone's voice", () => {
    const form = { ...toAssistantFormData(withOpenAi), transcriptionProvider: 'browser' as const };

    expect(toVoiceUpdate({ ...form, speechProvider: 'browser', openAiKey: 'left over' })).toEqual({
      transcriptionProvider: 'browser',
      transcriptionModel: null,
      speechProvider: 'browser',
      speechVoice: null,
    });
  });

  it('lets a shop on Deepgram keep it, with its own key and model', () => {
    const onDeepgram = {
      ...saved,
      transcription: {
        provider: 'deepgram' as const,
        isConfigured: true,
        keyHint: '9876',
        model: 'nova-2',
      },
    };
    const form = toAssistantFormData(onDeepgram);

    expect(missingVoiceKey(form, onDeepgram)).toBeNull();
    expect(toVoiceUpdate(form)).toEqual({
      transcriptionProvider: 'deepgram',
      speechProvider: 'browser',
      speechVoice: null,
    });
    expect(toVoiceUpdate({ ...form, deepgramKey: ' dg-new ' })).toMatchObject({
      transcriptionKey: 'dg-new',
    });
    expect(missingVoiceKey(form, saved)).toBe('deepgram');
  });

  it('sends who does each task, and the DeepSeek key once it is typed', () => {
    const form = toAssistantFormData(saved);

    expect(isModelsFormDirty(form, saved)).toBe(false);
    expect(toModelsUpdate({ ...form, summaryProvider: 'openai' })).toEqual({
      receptionProvider: 'claude',
      receptionModel: null,
      summaryProvider: 'openai',
      summaryModel: null,
    });
    // Loaded ahead from the keys list, before any task uses it.
    expect(toModelsUpdate({ ...form, deepseekKey: 'sk-ds' })).toMatchObject({
      deepseekKey: 'sk-ds',
    });
    const onDeepSeek = { ...form, receptionProvider: 'deepseek' as const, deepseekKey: ' sk-ds ' };
    expect(isModelsFormDirty(onDeepSeek, saved)).toBe(true);
    expect(toModelsUpdate(onDeepSeek)).toMatchObject({
      receptionProvider: 'deepseek',
      deepseekKey: 'sk-ds',
    });
  });

  it("says whether a provider's key is still missing", () => {
    const form = toAssistantFormData(saved);

    expect(isLanguageKeyMissing('claude', form, saved)).toBe(false);
    expect(isLanguageKeyMissing('claude', form, { ...saved, isConfigured: false })).toBe(true);
    // OpenAI takes the voice section's key; without one there is nothing to type here.
    expect(isLanguageKeyMissing('openai', form, saved)).toBe(true);
    expect(isLanguageKeyMissing('openai', form, withOpenAi)).toBe(false);
    expect(isLanguageKeyMissing('deepseek', form, saved)).toBe(true);
    expect(isLanguageKeyMissing('deepseek', { ...form, deepseekKey: 'sk-ds' }, saved)).toBe(false);
    expect(
      isLanguageKeyMissing('deepseek', form, {
        ...saved,
        deepseek: { isConfigured: true, keyHint: '9876' },
      })
    ).toBe(false);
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
