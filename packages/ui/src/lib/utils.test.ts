import { describe, expect, it } from 'vitest';

import { cn } from './utils';

describe('cn', () => {
  it('joins class names', () => {
    expect(cn('px-2', 'py-1')).toBe('px-2 py-1');
  });

  it('drops falsy values so conditional classes stay readable at call sites', () => {
    // `cond && 'class'` collapses to one of these when cond is false.
    expect(cn('px-2', undefined, null, '')).toBe('px-2');
  });

  it('lets the last conflicting Tailwind utility win', () => {
    // This is the whole reason cn exists over a plain join: a variant override
    // passed via className must beat the component's own default.
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });
});
