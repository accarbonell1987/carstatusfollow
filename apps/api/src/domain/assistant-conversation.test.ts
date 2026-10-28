import { describe, expect, it } from 'vitest';

import { parseMessageLinks } from './assistant-conversation.js';

describe('parseMessageLinks', () => {
  it('reads the links an answer was stored with', () => {
    const links = [
      { kind: 'order', id: 'o1', label: 'Orden 12' },
      { kind: 'vehicle', id: 'v1', label: 'ABC123' },
      { kind: 'customer', id: 'c1', label: 'Ana' },
    ];

    expect(parseMessageLinks(links)).toEqual(links);
  });

  it('gives an empty list when there is nothing usable stored', () => {
    expect(parseMessageLinks(null)).toEqual([]);
    expect(parseMessageLinks('nope')).toEqual([]);
    expect(parseMessageLinks({ kind: 'order', id: 'o1', label: 'x' })).toEqual([]);
  });

  it('drops the entries that are not a link', () => {
    const valid = { kind: 'order', id: 'o1', label: 'Orden 12' };

    expect(
      parseMessageLinks([
        valid,
        { kind: 'invoice', id: 'i1', label: 'Factura' },
        { kind: 'order', id: 5, label: 'bad id' },
        { kind: 'order', id: 'o2' },
        null,
        'order',
      ])
    ).toEqual([valid]);
  });
});
