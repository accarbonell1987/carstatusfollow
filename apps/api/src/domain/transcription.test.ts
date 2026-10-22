import { describe, expect, it } from 'vitest';

import {
  audioTypeOf,
  combineDictation,
  intakeAudioKey,
  transcriptionTerms,
} from './transcription.js';

describe('audioTypeOf', () => {
  it('drops the codecs and refuses what is not audio', () => {
    expect(audioTypeOf('audio/webm;codecs=opus')).toBe('audio/webm');
    expect(audioTypeOf('Audio/MP4')).toBe('audio/mp4');
    expect(audioTypeOf('video/mp4')).toBeNull();
    expect(audioTypeOf('')).toBeNull();
  });
});

describe('intakeAudioKey', () => {
  it("files the voice note under its shop's draft", () => {
    expect(intakeAudioKey('shop-1', 'draft-1', 'audio/mp4')).toBe(
      'shops/shop-1/intakes/draft-1/audio.m4a'
    );
  });
});

describe('transcriptionTerms', () => {
  it("puts the shop's words first and repeats none", () => {
    expect(
      transcriptionTerms({
        vocabulary: 'chapería = carrocería\ntren delantero; Pastillas',
        catalog: ['pastillas', 'Cambio de aceite', 'x'.repeat(41)],
      })
    ).toEqual(['chapería', 'carrocería', 'tren delantero', 'Pastillas', 'Cambio de aceite']);
  });

  it('keeps the list short enough for every provider', () => {
    const catalog = Array.from({ length: 100 }, (_item, index) => `Servicio ${String(index)}`);

    expect(transcriptionTerms({ vocabulary: null, catalog })).toHaveLength(60);
  });
});

describe('combineDictation', () => {
  it('puts what was said before what was typed', () => {
    expect(combineDictation(' Hilux de Ana ', 'Tanque a la mitad')).toBe(
      'Hilux de Ana\n\nTanque a la mitad'
    );
    expect(combineDictation(null, 'Service')).toBe('Service');
    expect(combineDictation(null, '')).toBe('');
  });
});
