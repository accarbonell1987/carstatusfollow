import { describe, expect, it } from 'vitest';

import { parseJsonl } from './eval-support.js';

describe('parseJsonl', () => {
  it('reads one value per line and skips blank lines', () => {
    expect(parseJsonl('{"id":1}\n\n  \n{"id":2}\n', (value) => value)).toEqual([
      { id: 1 },
      { id: 2 },
    ]);
  });

  it('hands each value to the parser', () => {
    const ids = parseJsonl('{"id":"a"}\n{"id":"b"}', (value) => (value as { id: string }).id);

    expect(ids).toEqual(['a', 'b']);
  });

  it('names the line of a value that is not JSON or that the parser rejects', () => {
    expect(() => parseJsonl('{"id":1}\n{oops', (value) => value)).toThrow(/line 2/);
    expect(() =>
      parseJsonl('{"id":1}\n\n{"id":2}', (value) => {
        if ((value as { id: number }).id === 2) {
          throw new Error('bad case');
        }
        return value;
      })
    ).toThrow('line 3: bad case');
  });
});
