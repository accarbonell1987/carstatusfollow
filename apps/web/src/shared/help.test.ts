import { describe, expect, it } from 'vitest';

import { getSectionText, splitEmphasis } from './help';

describe('splitEmphasis', () => {
  it('marks the words between double asterisks as strong', () => {
    expect(splitEmphasis('Tocá **Guardar** y listo.')).toEqual([
      { text: 'Tocá ', isStrong: false },
      { text: 'Guardar', isStrong: true },
      { text: ' y listo.', isStrong: false },
    ]);
  });

  it('leaves text without marks as it is', () => {
    expect(splitEmphasis('Sin marcas')).toEqual([{ text: 'Sin marcas', isStrong: false }]);
  });
});

describe('getSectionText', () => {
  it('joins every block without the emphasis marks', () => {
    const text = getSectionText({
      id: 'sample',
      title: 'Título',
      audience: 'Solo el dueño',
      blocks: [
        { kind: 'steps', items: ['Tocá **Sumar persona**.'] },
        { kind: 'terms', items: [{ term: 'Recibida', description: 'El vehículo entró.' }] },
      ],
    });

    expect(text).toBe('Título Solo el dueño Tocá Sumar persona. Recibida El vehículo entró.');
  });
});
